package site.n3d.tf

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import okio.ByteString.Companion.toByteString
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min

const val SITE = "https://tf.n3d.site"
private const val WS_BASE = "wss://tf.n3d.site"
private const val MAX_FILE_BYTES = 5L * 1024 * 1024 * 1024
const val MAX_TEXT_CHARS = 50_000
private const val MAX_QUEUED_BYTES = 4L * 1024 * 1024
private const val OFFER_TIMEOUT_MS = 2 * 60 * 1000L
/** How long a send waits for a P2P check that is still running (Auto mode). */
private const val AUTO_CHECK_WAIT_MS = 2_000L
/**
 * A receive fails after this long with no new data, as on the web: a sender
 * that vanished without a "file-abort" would otherwise leave it waiting forever.
 */
private const val RECEIVE_TIMEOUT_MS = 5 * 60 * 1000L
private const val PING_MS = 25_000L
/** Transfers and texts kept on screen. */
private const val MAX_ITEMS = 50
private const val LAST_CHANNEL = "last_channel"
private const val RECENT_CHANNEL = "recent_channel"
/** Leave a channel after this long with nothing sent or received, so the background service stops. */
private const val IDLE_LEAVE_MS = 60 * 60 * 1000L
private const val MAX_RECONNECTS = 10
private const val TAG = "ThrowClient"

enum class Conn { Idle, Connecting, Open, Reconnecting, Failed }

class Transfer(val id: String, val name: String, val type: String, val size: Long, val outgoing: Boolean) {
    var bytes by mutableLongStateOf(0L)
    var status by mutableStateOf("Waiting")
    var active by mutableStateOf(true)
    var savedUri by mutableStateOf<Uri?>(null)
    @Volatile var cancelled = false
}

/** Several files sent together: the receiver answers once for all [count] of them. */
data class Batch(val id: String, val count: Int, val size: Long)

data class Offer(val id: String, val name: String, val type: String, val size: Long, val batch: Batch? = null)

data class TextMsg(val text: String, val incoming: Boolean, val key: String = UUID.randomUUID().toString())

private enum class Path { Relay, P2P }

private class Incoming(val t: Transfer) {
    /** Fixed by the first chunk; chunks from the other path are ignored. */
    var path: Path? = null
    /** When data last arrived; see RECEIVE_TIMEOUT_MS. */
    var lastData = System.currentTimeMillis()
    var watchdog: Job? = null

    // Only touched on the disk thread, in arrival order.
    /** The hidden (pending) Downloads entry the bytes are written into. */
    var uri: Uri? = null
    var out: OutputStream? = null
    val hasher = ChunkHasher()
    /** Why writing failed, if it did. */
    var failed: String? = null
}

private class Answer(val kind: String, val p2p: Boolean = false, val from: String? = null)

/**
 * Client for the ThrowFiles Worker (worker/channel.ts), with the same
 * protocol as the web client: offer → accept → bytes → done. Bytes go over a
 * direct WebRTC link when one works (P2P.kt), otherwise over the relay
 * (file-start → binary frames → file-done). This is the web's "Auto" mode;
 * there is no P2P-only or relay-only switch.
 *
 * All protocol state is touched only on one thread ([thread]); Compose state is
 * written from there, which the snapshot system allows.
 */
class ThrowClient(private val app: Context) {
    private val thread = Executors.newSingleThreadExecutor().asCoroutineDispatcher()
    /**
     * Writes and hashes received bytes, so big files don't hold up the socket.
     * One thread: chunks queued here are written in the order they arrived.
     * shortcut: the queue is unbounded; if storage were slower than the
     * network, unwritten chunks would pile up in memory. Bound it if that shows.
     */
    private val disk = Executors.newSingleThreadExecutor().asCoroutineDispatcher()
    // A bug in one action shows a message instead of killing the app.
    private val scope = CoroutineScope(SupervisorJob() + thread + CoroutineExceptionHandler { _, e ->
        Log.e(TAG, "action failed", e)
        notice = "Something went wrong: ${e.message}"
    })
    // No read timeout: the socket idles between transfers; our pings keep it alive.
    private val http = OkHttpClient.Builder().readTimeout(0, TimeUnit.MILLISECONDS).build()
    /** This device's id on the Worker and in P2P discovery (as socket.clientId on the web). */
    private val clientId = UUID.randomUUID().toString()
    private val prefs = app.getSharedPreferences("throwfiles", Context.MODE_PRIVATE)

    var channel by mutableStateOf<String?>(null); private set
    var conn by mutableStateOf(Conn.Idle); private set
    var devices by mutableIntStateOf(0); private set
    /** A one-line message for the UI to show once, then clear. */
    var notice by mutableStateOf<String?>(null)
    val offers = mutableStateListOf<Offer>()
    val transfers = mutableStateListOf<Transfer>()
    val texts = mutableStateListOf<TextMsg>()

    /** Bumped when something worth a buzz happens; the screen turns them into haptics. */
    var offerBuzz by mutableIntStateOf(0); private set
    var doneBuzz by mutableIntStateOf(0); private set
    var failBuzz by mutableIntStateOf(0); private set

    /** Joined a channel (its code) or left (null). Called on the protocol thread. */
    var onChannelChanged: (String?) -> Unit = {}
    /** A new file offer arrived, or one went away (accepted, declined, withdrawn). */
    var onOffer: (Offer) -> Unit = {}
    var onOfferGone: (String) -> Unit = {}

    val p2p = PeerLinks(app, scope, clientId,
        sendRtc = { id, data -> emit(JSONObject().put("type", "rtc").put("id", id).put("data", data)) },
        onIncoming = ::onIncomingChannel,
    )

    private var ws: WebSocket? = null
    private var attempts = 0
    private var retryJob: Job? = null
    private var pingJob: Job? = null
    private val queued = mutableListOf<String>()
    private val answers = HashMap<String, CompletableDeferred<Answer>>()
    private val declines = HashMap<String, Int>()
    private val incoming = HashMap<String, Incoming>()
    private val sendLock = Mutex()
    /** Batches this device said yes or no to: their other files get the same answer. */
    private val acceptedBatches = HashSet<String>()
    private val declinedBatches = HashSet<String>()

    /** False while the app is on screen: nobody gets dropped from a channel they're looking at. */
    var canAutoLeave: () -> Boolean = { true }
    @Volatile private var lastActivity = System.currentTimeMillis()

    /** Something was sent, received or looked at: the idle hour starts again. */
    fun touch() { lastActivity = System.currentTimeMillis() }

    init {
        scope.launch {
            while (true) {
                delay(60_000)
                if (channel != null && transfers.none { it.active } && offers.isEmpty() &&
                    System.currentTimeMillis() - lastActivity > IDLE_LEAVE_MS && canAutoLeave()
                ) {
                    notice = "Left $channel after an hour without use"
                    leave()
                }
            }
        }
    }

    // ── Public API (safe from any thread) ───────────────────────────────────

    fun join(code: String) = scope.launch {
        if (!ChannelCode.isValid(code) || (channel == code && ws != null)) return@launch
        teardown()
        p2p.reset()
        channel = code
        onChannelChanged(code)
        touch()
        prefs.edit().putString(LAST_CHANNEL, code).putString(RECENT_CHANNEL, code).apply()
        attempts = 0
        connect()
    }

    fun leave() = scope.launch {
        teardown()
        p2p.reset()
        channel = null
        onChannelChanged(null)
        prefs.edit().remove(LAST_CHANNEL).apply()
        devices = 0
        conn = Conn.Idle
    }

    /**
     * Back on the channel this device was on when Android stopped the app to
     * free memory. Leaving on purpose forgets it, so this only undoes the kill.
     */
    fun rejoinLast() = scope.launch {
        if (channel == null) prefs.getString(LAST_CHANNEL, null)?.let { join(it) }
    }

    /** The channel joined most recently, kept after leaving it: what the Quick Settings tile joins. */
    val recentChannel: String? get() = prefs.getString(RECENT_CHANNEL, null)

    fun retry() = scope.launch {
        teardown()
        attempts = 0
        connect()
    }

    fun close() {
        scope.launch { teardown(); p2p.reset() }
        scope.launch { scope.cancel(); thread.close() }
    }

    fun accept(offer: Offer) = scope.launch {
        if (!offers.remove(offer)) return@launch
        offer.batch?.let { acceptedBatches.add(it.id) }
        onOfferGone(offer.id)
        val t = Transfer(offer.id, offer.name, offer.type, offer.size, outgoing = false)
        addTransfer(t)
        val inc = Incoming(t)
        incoming[offer.id] = inc
        // Bytes go straight into Downloads, hidden until the file is complete
        // and verified: no temporary copy, so no doubled disk space or time.
        scope.launch(disk) {
            try {
                val uri = newDownload(offer.name, offer.type)
                inc.uri = uri
                inc.out = app.contentResolver.openOutputStream(uri)!!.buffered(1 shl 18)
            } catch (e: Exception) {
                inc.failed = "Couldn't save: ${e.message}"
            }
        }
        inc.watchdog = scope.launch {
            while (true) {
                delay(15_000)
                if (System.currentTimeMillis() - inc.lastData > RECEIVE_TIMEOUT_MS && incoming.remove(offer.id) === inc) {
                    discard(inc, "Timed out, not saved")
                }
            }
        }
        // The sender opens a DataChannel on our live link if it has one, else uses the relay.
        emit(JSONObject().put("type", "file-accept").put("id", offer.id).put("p2p", true).put("from", clientId))
    }

    fun decline(offer: Offer) = scope.launch {
        if (!offers.remove(offer)) return@launch
        offer.batch?.let { declinedBatches.add(it.id) }
        onOfferGone(offer.id)
        emit(JSONObject().put("type", "file-decline").put("id", offer.id))
    }

    fun cancel(t: Transfer) = scope.launch {
        if (t.outgoing) {
            t.cancelled = true
            answers[t.id]?.complete(Answer("cancelled"))
        } else {
            incoming.remove(t.id)?.let { discard(it, "Cancelled") }
        }
    }

    fun sendText(text: String) = scope.launch {
        if (text.isBlank()) return@launch
        if (text.length > MAX_TEXT_CHARS) { notice = "Text is longer than $MAX_TEXT_CHARS characters."; return@launch }
        if (conn != Conn.Open) { notice = "Not connected"; return@launch }
        emit(JSONObject().put("type", "text").put("id", UUID.randomUUID().toString()).put("text", text))
        addText(TextMsg(text, incoming = false))
        touch()
    }

    /**
     * Offer each file in turn, one transfer at a time. Several files go as a
     * batch, so the receiver answers once; a no (or no answer) stops the rest.
     */
    fun sendFiles(uris: List<Uri>) = scope.launch {
        touch()
        sendLock.withLock {
            val metas = uris.map { it to describe(it) }
            val batch = if (uris.size > 1) {
                Batch(UUID.randomUUID().toString(), uris.size, metas.sumOf { max(0L, it.second.second) })
            } else null
            for ((uri, meta) in metas) if (!sendOne(uri, meta, batch) && batch != null) break
        }
    }

    /** The file's display name and size (-1 when unknown). */
    private suspend fun describe(uri: Uri): Pair<String, Long> = withContext(Dispatchers.IO) {
        app.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use {
            if (!it.moveToFirst()) null
            else (it.getString(0) ?: "file") to (if (it.isNull(1)) -1L else it.getLong(1))
        }
    } ?: ("file" to -1L)

    // ── Socket ──────────────────────────────────────────────────────────────

    private fun connect() {
        val ch = channel ?: return
        conn = if (attempts > 0) Conn.Reconnecting else Conn.Connecting
        val req = Request.Builder()
            .url("$WS_BASE/?channel=$ch&client=$clientId")
            // The Worker only accepts sockets from the site's origin.
            .header("Origin", SITE)
            .build()
        ws = http.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) = on(webSocket) { opened(webSocket) }
            override fun onMessage(webSocket: WebSocket, text: String) = on(webSocket) {
                if (text != "pong") control(JSONObject(text))
            }
            override fun onMessage(webSocket: WebSocket, bytes: ByteString) = on(webSocket) { binary(bytes.toByteArray()) }
            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) = on(webSocket) {
                if (code == 4000) notice = "This device connected again elsewhere."
                closed()
            }
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) = on(webSocket) {
                if (response?.code == 429) notice = "This channel is full (8 devices)."
                closed()
            }
        })
    }

    /** Run [block] on the protocol thread if [w] is still the current socket. */
    private fun on(w: WebSocket, block: () -> Unit) {
        scope.launch {
            if (w !== ws) return@launch
            try { block() } catch (e: Exception) { Log.w(TAG, "message failed", e) }
        }
    }

    private fun opened(w: WebSocket) {
        attempts = 0
        conn = Conn.Open
        w.send(JSONObject().put("type", "hello").toString())
        queued.forEach { w.send(it) }
        queued.clear()
        pingJob = scope.launch { while (true) { delay(PING_MS); w.send("ping") } }
    }

    private fun closed() {
        ws?.cancel()
        ws = null
        pingJob?.cancel()
        lost()
        if (channel == null) return
        if (attempts >= MAX_RECONNECTS) { conn = Conn.Failed; return }
        attempts++
        conn = Conn.Reconnecting
        val backoff = min(1000L shl (attempts - 1), 30_000L) + (0..1000).random()
        retryJob = scope.launch { delay(backoff); connect() }
    }

    private fun teardown() {
        retryJob?.cancel()
        pingJob?.cancel()
        queued.clear()
        ws?.close(1000, "client closing")
        ws = null
        lost()
    }

    /** The socket is gone: offers and relay byte offsets are invalid; P2P transfers carry on. */
    private fun lost() {
        answers.values.forEach { it.complete(Answer("disconnected")) }
        offers.forEach { onOfferGone(it.id) }
        offers.clear()
        incoming.values.filter { it.path != Path.P2P }.forEach {
            incoming.remove(it.t.id)
            discard(it, "Connection lost")
        }
    }

    private fun emit(msg: JSONObject) {
        val s = msg.toString()
        val w = ws
        if (conn == Conn.Open && w != null) w.send(s) else queued.add(s)
    }

    // ── Receiving ───────────────────────────────────────────────────────────

    private fun control(msg: JSONObject) {
        val id = msg.optString("id")
        when (msg.optString("type")) {
            "channel-joined" -> p2p.onJoined()
            "connections" -> devices = msg.optInt("count")
            "user-joined" -> notice = "A device joined"
            "peer-left" -> if (msg.optString("channel") == channel) p2p.onPeerLeft(msg.optString("client"))
            "rtc" -> if (msg.optString("channel") == channel && id.isNotEmpty()) p2p.onRtc(id, msg.optString("data"))
            "file-offer" -> {
                if (msg.optString("channel") != channel || id.isEmpty()) return
                val size = msg.optLong("size")
                if (size <= 0 || size > MAX_FILE_BYTES) {
                    emit(JSONObject().put("type", "file-decline").put("id", id))
                    return
                }
                if (offers.any { it.id == id }) return
                val name = msg.optString("name").ifBlank { "download" }
                val batch = msg.optString("batch").takeIf { it.isNotEmpty() && msg.optInt("batchCount") > 1 }
                    ?.let { Batch(it, msg.optInt("batchCount"), msg.optLong("batchSize")) }
                if (batch != null && batch.id in declinedBatches) {
                    emit(JSONObject().put("type", "file-decline").put("id", id))
                    return
                }
                val offer = Offer(id, name, typeFor(name, msg.optString("fileType")), size, batch)
                offers.add(offer)
                touch()
                // The rest of a batch the user already took comes in without asking again.
                if (batch != null && batch.id in acceptedBatches) accept(offer) else { offerBuzz++; onOffer(offer) }
            }
            "file-accept" -> answers[id]?.complete(Answer(
                "accept", msg.optBoolean("p2p"), msg.optString("from").takeIf { it.isNotEmpty() },
            ))
            "file-decline" -> {
                val n = (declines[id] ?: 0) + 1
                declines[id] = n
                // Only fail once every other device has said no.
                if (n >= max(1, devices - 1)) answers[id]?.complete(Answer("decline"))
            }
            // Relay "file-done" only finishes relay transfers; P2P ones finish on their DataChannel.
            "file-done" -> if (incoming[id]?.path != Path.P2P) finish(id, parseHash(msg.optString("sha256")))
            "file-abort" -> {
                if (offers.removeAll { it.id == id }) onOfferGone(id)
                incoming.remove(id)?.let {
                    discard(it, if (msg.optString("reason") == "p2p-failed")
                        "Sender needs P2P"
                    else "Sender cancelled")
                }
            }
            "text" -> {
                val text = msg.optString("text")
                if (msg.optString("channel") == channel && text.isNotBlank()) {
                    addText(TextMsg(text.take(MAX_TEXT_CHARS), incoming = true))
                    touch()
                }
            }
        }
    }

    private fun binary(frame: ByteArray) {
        val (header, at) = Wire.parse(frame) ?: return
        if (header.optString("channel") != channel) return
        // Chunks for offers this device did not accept are dropped unread.
        val inc = incoming[header.optString("id")] ?: return
        chunk(inc, Path.Relay, frame, at, frame.size - at)
    }

    /** A per-file DataChannel from the sender (see P2P.kt). */
    private fun onIncomingChannel(transferId: String, pipe: Pipe) {
        val inc = incoming[transferId]
        if (inc == null) { pipe.close(); return } // not a transfer this device accepted
        var finished = false
        pipe.onMessage = { bytes, binary ->
            if (binary) chunk(inc, Path.P2P, bytes, 0, bytes.size)
            else {
                val msg = try { JSONObject(String(bytes)) } catch (e: Exception) { null }
                when (msg?.optString("t")) {
                    "done" -> if (inc.path == Path.P2P) { finished = true; finish(transferId, parseHash(msg.optString("sha256"))) }
                    "abort" -> { finished = true; incoming.remove(transferId)?.let { discard(it, "Sender cancelled") } }
                }
            }
        }
        pipe.onClose = {
            // Closed before any data: the sender fell back to the relay, which carries on.
            if (!finished && inc.path == Path.P2P && incoming.remove(transferId) != null) {
                discard(inc, "P2P lost, not saved")
            }
        }
    }

    private fun chunk(inc: Incoming, path: Path, buf: ByteArray, off: Int, len: Int) {
        if (incoming[inc.t.id] !== inc || len == 0) return
        if (inc.path == null) {
            inc.path = path
            inc.t.status = if (path == Path.P2P) "P2P" else "Relay"
        }
        if (inc.path != path) return
        if (inc.t.bytes + len > inc.t.size) {
            incoming.remove(inc.t.id)
            discard(inc, "Bad data, not saved")
            return
        }
        inc.t.bytes += len
        inc.lastData = System.currentTimeMillis()
        touch()
        // [buf] is never reused (one array per frame or message), so it can be queued as is.
        scope.launch(disk) {
            val out = inc.out
            if (inc.failed != null || out == null) return@launch
            try {
                out.write(buf, off, len)
                inc.hasher.add(buf, off, len)
            } catch (e: IOException) {
                inc.failed = "Couldn't write: ${e.message}"
                scope.launch { if (incoming.remove(inc.t.id) === inc) discard(inc, inc.failed!!) }
            }
        }
    }

    private fun finish(id: String, sha256: String?) {
        val inc = incoming.remove(id) ?: return
        val t = inc.t
        inc.watchdog?.cancel()
        if (t.bytes != t.size) return discard(inc, "Incomplete, not saved")
        val via = if (inc.path == Path.P2P) "P2P" else "Relay"
        t.status = "Saving…"
        // Queued after every chunk of this file, so all its bytes are written by now.
        scope.launch(disk) {
            val problem = inc.failed
                ?: runCatching { inc.out!!.close() }.exceptionOrNull()?.let { "Couldn't save: ${it.message}" }
                ?: if (sha256 != null && sha256 != inc.hasher.hex()) "Corrupted, not saved" else null
            val uri = inc.uri
            if (problem == null && uri != null) {
                val shown = runCatching {
                    app.contentResolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
                }
                if (shown.isSuccess) {
                    t.savedUri = uri
                    t.status = "Saved · $via"
                    doneBuzz++
                } else {
                    deleteQuietly(uri)
                    t.status = "Couldn't save: ${shown.exceptionOrNull()?.message}"
                }
            } else {
                uri?.let(::deleteQuietly)
                t.status = problem ?: "Couldn't save"
            }
            t.active = false
        }
    }

    private fun discard(inc: Incoming, why: String) {
        failBuzz++
        inc.watchdog?.cancel()
        inc.t.status = why
        inc.t.active = false
        // After any chunks still queued, so nothing writes to the entry once it's gone.
        scope.launch(disk) {
            runCatching { inc.out?.close() }
            inc.uri?.let(::deleteQuietly)
        }
    }

    private fun deleteQuietly(uri: Uri) {
        runCatching { app.contentResolver.delete(uri, null, null) }
    }

    private fun parseHash(s: String) = s.takeIf { Regex("^[0-9a-f]{64}$").matches(it) }

    /**
     * The sender's type, or one guessed from the name when it has none. Browsers
     * often send .apk and other files as "application/octet-stream", which no
     * app on Android offers to open.
     */
    private fun typeFor(name: String, claimed: String): String {
        if (claimed.isNotBlank() && claimed != "application/octet-stream") return claimed
        val ext = name.substringAfterLast('.', "").lowercase()
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "application/octet-stream"
    }

    /**
     * A new, hidden Downloads entry. It stays hidden (IS_PENDING) until finish()
     * reveals it; Android removes pending entries left behind after a week.
     */
    private fun newDownload(name: String, type: String): Uri {
        // Name and type come from the other device: keep them from forming a path.
        val safeName = name.replace(Regex("[/\\\\\\p{Cntrl}]"), "_").trim().take(255).ifBlank { "download" }
        val safeType = type.takeIf { Regex("^[\\w.+-]+/[\\w.+-]+$").matches(it) } ?: "application/octet-stream"
        val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
            put(MediaStore.Downloads.MIME_TYPE, safeType)
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        return app.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: throw IOException("Downloads is not available")
    }

    /** Newest first; past MAX_ITEMS the oldest finished one goes. */
    private fun addTransfer(t: Transfer) {
        transfers.add(0, t)
        if (transfers.size > MAX_ITEMS) transfers.lastOrNull { !it.active }?.let(transfers::remove)
    }

    private fun addText(m: TextMsg) {
        texts.add(0, m)
        if (texts.size > MAX_ITEMS) texts.removeAt(texts.lastIndex)
    }

    // ── Sending ─────────────────────────────────────────────────────────────

    /** Offers and sends one file. Returns whether a receiver accepted it. */
    private suspend fun sendOne(uri: Uri, meta: Pair<String, Long>, batch: Batch?): Boolean {
        val (name, size) = meta
        val type = app.contentResolver.getType(uri) ?: "application/octet-stream"
        when {
            // A file that can't be sent doesn't stop the rest of a batch.
            size <= 0 -> { notice = "$name is empty or its size is unknown."; return true }
            size > MAX_FILE_BYTES -> { notice = "$name is over the 5 GB limit."; return true }
            name.length > 255 -> { notice = "File names must be at most 255 characters."; return true }
            conn != Conn.Open -> { notice = "Not connected"; return false }
        }

        val id = UUID.randomUUID().toString()
        val t = Transfer(id, name, type, size, outgoing = true)
        addTransfer(t)
        val info = JSONObject().put("id", id).put("name", name).put("fileType", type).put("size", size)
            .put("compressed", false)
        batch?.let { info.put("batch", it.id).put("batchCount", it.count).put("batchSize", it.size) }

        // Nothing is sent until a receiver accepts.
        val pending = CompletableDeferred<Answer>()
        answers[id] = pending
        emit(JSONObject(info.toString()).put("type", "file-offer"))
        val answer = withTimeoutOrNull(OFFER_TIMEOUT_MS) { pending.await() } ?: Answer("timeout")
        answers.remove(id)
        declines.remove(id)
        if (answer.kind != "accept") {
            emit(JSONObject().put("type", "file-abort").put("id", id).put("name", name))
            t.status = when (answer.kind) {
                "decline" -> "Declined"
                "timeout" -> "No answer"
                "cancelled" -> "Cancelled"
                else -> "Connection lost"
            }
            t.active = false
            return false
        }

        // Auto: the live direct link to the receiver if it has one, else the relay.
        val pipe = if (answer.p2p) p2p.openChannel(answer.from, id, AUTO_CHECK_WAIT_MS) else null
        if (t.cancelled) { pipe?.close(); fail(t, "Cancelled"); return true }
        if (pipe != null) sendOverP2P(uri, t, pipe) else sendOverRelay(uri, t, info)
        return true
    }

    private suspend fun sendOverRelay(uri: Uri, t: Transfer, info: JSONObject) {
        val socket = ws ?: return fail(t, "Connection lost")
        emit(JSONObject(info.toString()).put("type", "file-start"))
        t.status = "Relay"
        val header = JSONObject(info.toString()).put("type", "file-chunk").put("channel", channel)
            .toString().toByteArray()
        val hasher = ChunkHasher()
        val problem = stream(uri, t, Wire.pickChunkSize(t.size), hasher) { buf, n ->
            // Back-pressure: OkHttp closes the socket if its queue passes 16 MiB.
            while (socket.queueSize() > MAX_QUEUED_BYTES && ws === socket) delay(50)
            ws === socket && socket.send(Wire.frame(header, buf, n).toByteString())
        }
        if (problem != null) return fail(t, problem)
        emit(JSONObject(info.toString()).put("type", "file-done").put("sha256", hasher.hex()))
        t.status = "Sent · Relay"
        doneBuzz++
        t.active = false
    }

    /** Raw chunks over a DataChannel, then {"t":"done"}; the Worker never sees the bytes. */
    private suspend fun sendOverP2P(uri: Uri, t: Transfer, pipe: Pipe) {
        t.status = "P2P"
        val hasher = ChunkHasher()
        val problem = stream(uri, t, pipe.chunkSize, hasher) { buf, n ->
            while (pipe.dc.bufferedAmount() > P2P_HIGH_WATER && !pipe.closed) delay(10)
            !pipe.closed && pipe.send(buf, 0, n)
        }
        if (problem != null) {
            pipe.sendText("""{"t":"abort"}""")
            pipe.close()
            return fail(t, if (problem == "Connection lost") "P2P lost" else problem)
        }
        pipe.sendText(JSONObject().put("t", "done").put("sha256", hasher.hex()).toString())
        // Closing with data still queued would drop it.
        while (!pipe.closed && pipe.dc.bufferedAmount() > 0) delay(50)
        scope.launch { delay(2_000); pipe.close() }
        t.status = "Sent · P2P"
        doneBuzz++
        t.active = false
    }

    /**
     * Read the file in chunks of [chunkSize], hash each into [hasher] (both off
     * the socket thread) and hand it to [send], which returns false if it could
     * not go out. Returns why it stopped, or null.
     */
    private suspend fun stream(
        uri: Uri, t: Transfer, chunkSize: Int, hasher: ChunkHasher,
        send: suspend (ByteArray, Int) -> Boolean,
    ): String? {
        val buf = ByteArray(chunkSize)
        try {
            val input = withContext(Dispatchers.IO) { app.contentResolver.openInputStream(uri) }
                ?: return "Couldn't open the file"
            input.use {
                while (t.bytes < t.size) {
                    if (t.cancelled) return "Cancelled"
                    val n = withContext(Dispatchers.IO) {
                        readFully(input, buf, min(buf.size.toLong(), t.size - t.bytes).toInt())
                            .also { if (it > 0) hasher.add(buf, 0, it) }
                    }
                    if (n <= 0) break
                    if (!send(buf, n)) return "Connection lost"
                    t.bytes += n
                    touch()
                }
            }
        } catch (e: IOException) {
            return "Couldn't read the file"
        }
        return if (t.bytes == t.size) null else "File changed"
    }

    private fun fail(t: Transfer, why: String) {
        failBuzz++
        emit(JSONObject().put("type", "file-abort").put("id", t.id).put("name", t.name))
        t.status = why
        t.active = false
    }

    private fun readFully(input: InputStream, buf: ByteArray, want: Int): Int {
        var got = 0
        while (got < want) {
            val n = input.read(buf, got, want - got)
            if (n < 0) break
            got += n
        }
        return got
    }
}
