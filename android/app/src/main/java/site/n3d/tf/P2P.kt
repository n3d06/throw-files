package site.n3d.tf

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject
import org.webrtc.DataChannel
import org.webrtc.IceCandidate
import org.webrtc.MediaConstraints
import org.webrtc.MediaStream
import org.webrtc.PeerConnection
import org.webrtc.PeerConnectionFactory
import org.webrtc.SdpObserver
import org.webrtc.SessionDescription
import java.nio.ByteBuffer
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

// Direct (P2P) links, a port of client/src/utils/peer-links.ts and p2p.ts so
// Android and browsers connect to each other the same way.
//
// Discovery rides the Worker's "rtc" forwarding under the id "probe":
//   {"hello": id, "fresh"?: true}  {"ready": id, "to": id}  {"failed": id, "to": id}
// For each pair, the larger id listens and the smaller connects once it hears
// "ready". The connection stays open; each file gets its own DataChannel
// labelled "file:<transfer id>". On it, binary messages are chunks in order
// and text messages are control: {"t":"done","sha256":...} or {"t":"abort"}.

private const val TAG = "P2P"
private const val PROBE = "probe"
private const val CONNECT_TIMEOUT_MS = 12_000L
private const val LISTEN_TIMEOUT_MS = CONNECT_TIMEOUT_MS + 5_000
private const val DISCONNECT_GRACE_MS = 3_000L
private const val CHANNEL_OPEN_TIMEOUT_MS = 3_000L
private const val FILE_LABEL = "file:"

/** Message size every WebRTC stack accepts. */
const val P2P_CHUNK_BYTES = 64 * 1024
/** Largest message worth sending, as in the web client (p2p.ts). */
private const val P2P_MAX_CHUNK_BYTES = 256 * 1024
/** The summary while a check runs; the UI shows a loading indicator next to it. */
const val CHECKING_P2P = "Checking P2P…"
/** Pause sending above this much queued data (the native queue tops out at 16 MB). */
const val P2P_HIGH_WATER = 8L * 1024 * 1024

/**
 * One DataChannel. Its callbacks arrive on WebRTC's thread; [post] moves them
 * onto the client's protocol thread, in order.
 */
class Pipe(val dc: DataChannel, private val post: (() -> Unit) -> Unit) : DataChannel.Observer {
    val open = CompletableDeferred<Boolean>()
    /** Bytes per message for a file sent on this channel (see chunkSizeFor). */
    var chunkSize = P2P_CHUNK_BYTES
    var closed = false; private set
    var onMessage: (ByteArray, Boolean) -> Unit = { _, _ -> }
    var onClose: () -> Unit = {}

    init {
        dc.registerObserver(this)
        if (dc.state() == DataChannel.State.OPEN) open.complete(true)
    }

    override fun onBufferedAmountChange(previousAmount: Long) {}

    override fun onStateChange() {
        val state = dc.state()
        post {
            when (state) {
                DataChannel.State.OPEN -> open.complete(true)
                DataChannel.State.CLOSED -> if (!closed) {
                    closed = true
                    open.complete(false)
                    onClose()
                }
                else -> {}
            }
        }
    }

    override fun onMessage(buffer: DataChannel.Buffer) {
        // The buffer is reused once this returns: copy it out first.
        val bytes = ByteArray(buffer.data.remaining()).also { buffer.data.get(it) }
        val binary = buffer.binary
        post { onMessage(bytes, binary) }
    }

    fun send(bytes: ByteArray, off: Int, len: Int): Boolean =
        dc.send(DataChannel.Buffer(ByteBuffer.wrap(bytes, off, len), true))

    fun sendText(text: String): Boolean =
        dc.send(DataChannel.Buffer(ByteBuffer.wrap(text.toByteArray()), false))

    fun close() = dc.close()
}

class PeerLinks(
    context: Context,
    private val scope: CoroutineScope,
    private val selfId: String,
    private val sendRtc: (id: String, data: String) -> Unit,
    /** A DataChannel another device opened to send this one a file. */
    private val onIncoming: (transferId: String, pipe: Pipe) -> Unit,
) {
    private enum class State { Checking, Ok, Failed }

    private inner class Peer(val id: String) {
        var state = State.Checking
        var link: Link? = null
        var timer: Job? = null
        var grace: Job? = null
        var restarted = false
    }

    /** One RTCPeerConnection; signals for it arrive tagged with [id]. */
    private inner class Link(val id: String, val peer: Peer) : PeerConnection.Observer {
        val pc: PeerConnection = factory.createPeerConnection(config, this)
            ?: throw IllegalStateException("WebRTC is unavailable")
        private val inbox = Channel<JSONObject>(Channel.UNLIMITED)
        private val pending = mutableListOf<IceCandidate>()
        private var haveRemote = false
        var closed = false; private set

        init {
            links[id] = this
            // Signals are applied strictly in arrival order, as in p2p.ts.
            scope.launch { for (s in inbox) try { handle(s) } catch (e: Exception) { Log.i(TAG, "signal ignored", e) } }
        }

        fun deliver(signal: JSONObject) { inbox.trySend(signal) }

        fun send(signal: JSONObject) = sendRtc(id, signal.toString())

        suspend fun offer(iceRestart: Boolean) {
            val constraints = MediaConstraints()
            if (iceRestart) constraints.mandatory.add(MediaConstraints.KeyValuePair("IceRestart", "true"))
            val description = sdp { pc.createOffer(it, constraints) }!!
            sdp { pc.setLocalDescription(it, description) }
            sendDescription(description)
        }

        private fun sendDescription(d: SessionDescription) = send(JSONObject().put("kind", "description")
            .put("description", JSONObject().put("type", d.type.canonicalForm()).put("sdp", d.description)))

        private suspend fun handle(signal: JSONObject) {
            if (closed) return
            if (signal.optString("kind") == "candidate") {
                val c = signal.optJSONObject("candidate") ?: return
                val line = c.optString("candidate")
                if (line.isEmpty()) return
                val mid = if (c.isNull("sdpMid")) null else c.optString("sdpMid")
                val candidate = IceCandidate(mid, c.optInt("sdpMLineIndex"), line)
                if (haveRemote) pc.addIceCandidate(candidate) else pending.add(candidate)
                return
            }
            val d = signal.optJSONObject("description") ?: return
            val type = SessionDescription.Type.fromCanonicalForm(d.getString("type"))
            sdp { pc.setRemoteDescription(it, SessionDescription(type, d.getString("sdp"))) }
            haveRemote = true
            pending.forEach { pc.addIceCandidate(it) }
            pending.clear()
            if (type == SessionDescription.Type.OFFER) {
                val answer = sdp { pc.createAnswer(it, MediaConstraints()) }!!
                sdp { pc.setLocalDescription(it, answer) }
                sendDescription(answer)
            }
        }

        fun close() {
            if (closed) return
            closed = true
            links.remove(id)
            inbox.close()
            // shortcut: close() without dispose() leaks a little native memory per
            // dropped peer; dispose would need every DataChannel disposed first.
            pc.close()
        }

        override fun onIceCandidate(c: IceCandidate) = post {
            if (!closed) send(JSONObject().put("kind", "candidate").put("candidate", JSONObject()
                .put("candidate", c.sdp).put("sdpMid", c.sdpMid).put("sdpMLineIndex", c.sdpMLineIndex)))
        }
        override fun onDataChannel(dc: DataChannel) = post { if (!closed) onRemoteChannel(this, dc) }
        override fun onConnectionChange(state: PeerConnection.PeerConnectionState) = post { if (!closed) onState(this, state) }
        override fun onSignalingChange(state: PeerConnection.SignalingState) {}
        override fun onIceConnectionChange(state: PeerConnection.IceConnectionState) {}
        override fun onIceConnectionReceivingChange(receiving: Boolean) {}
        override fun onIceGatheringChange(state: PeerConnection.IceGatheringState) {}
        override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>) {}
        override fun onAddStream(stream: MediaStream) {}
        override fun onRemoveStream(stream: MediaStream) {}
        override fun onRenegotiationNeeded() {}
    }

    private val factory: PeerConnectionFactory
    private val config = PeerConnection.RTCConfiguration(listOf(
        // Same free STUN servers as the web client (transfer-mode.ts).
        PeerConnection.IceServer.builder(listOf("stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"))
            .createIceServer(),
    )).apply { sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN }

    private val peers = HashMap<String, Peer>()
    private val links = HashMap<String, Link>()

    /** One line for the UI, or null when there is nothing to say. */
    var summary by mutableStateOf<String?>(null); private set

    init {
        PeerConnectionFactory.initialize(
            PeerConnectionFactory.InitializationOptions.builder(context.applicationContext).createInitializationOptions(),
        )
        factory = PeerConnectionFactory.builder().createPeerConnectionFactory()
    }

    private fun post(block: () -> Unit) {
        scope.launch { block() }
    }

    // ── Called by ThrowClient on the protocol thread ────────────────────────

    /** Joined (or rejoined) the channel: keep live links, re-check the rest. */
    fun onJoined() {
        peers.values.filter { !isLive(it) }.forEach { forget(it.id) }
        update()
        announce(fresh = true)
    }

    fun onPeerLeft(peerId: String) {
        if (peers.containsKey(peerId)) { forget(peerId); update() }
    }

    fun reset() {
        peers.keys.toList().forEach(::forget)
        update()
    }

    fun onRtc(id: String, data: String) {
        val msg = try { JSONObject(data) } catch (e: Exception) { return }
        if (id != PROBE) { links[id]?.deliver(msg); return }
        val hello = msg.optString("hello")
        val ready = msg.optString("ready")
        val failed = msg.optString("failed")
        val to = msg.optString("to")
        when {
            hello.isNotEmpty() && hello != selfId -> onHello(hello, msg.optBoolean("fresh"))
            ready.isNotEmpty() && to == selfId && peers[ready]?.state == State.Checking -> connect(ready)
            failed.isNotEmpty() && to == selfId -> peers[failed]?.let { settle(it, State.Failed) }
        }
    }

    /**
     * A DataChannel for one transfer on the live link to [peerId], waiting up
     * to [maxWaitMs] if its check is still running. Null if there is none.
     */
    suspend fun openChannel(peerId: String?, transferId: String, maxWaitMs: Long): Pipe? {
        if (peerId.isNullOrEmpty()) return null
        val deadline = System.currentTimeMillis() + maxWaitMs
        while (peers[peerId]?.state == State.Checking && System.currentTimeMillis() < deadline) delay(100)
        val peer = peers[peerId] ?: return null
        if (!isLive(peer)) return null
        val dc = peer.link?.pc?.createDataChannel(FILE_LABEL + transferId, DataChannel.Init().apply { ordered = true })
            ?: return null
        val pipe = Pipe(dc, ::post)
        if (withTimeoutOrNull(CHANNEL_OPEN_TIMEOUT_MS) { pipe.open.await() } == true) {
            peer.link?.pc?.let { pipe.chunkSize = chunkSizeFor(it) }
            Log.i(TAG, "file channel open, ${pipe.chunkSize / 1024} KB messages")
            return pipe
        }
        pipe.close()
        return null
    }

    // ── Probe ───────────────────────────────────────────────────────────────

    private fun onHello(peerId: String, fresh: Boolean) {
        peers[peerId]?.let { known ->
            if (!fresh || isLive(known)) return
            forget(peerId)
        }
        val peer = Peer(peerId)
        peers[peerId] = peer
        update()
        // Make sure the newcomer knows about this device too.
        announce(fresh = false)
        if (selfId > peerId) listen(peer)
    }

    /** This device listens; the peer offers once it hears "ready". */
    private fun listen(peer: Peer) {
        peer.link = Link("probe:${peer.id}:$selfId", peer)
        peer.timer = scope.launch { delay(LISTEN_TIMEOUT_MS); settle(peer, State.Failed) }
        sendProbe(JSONObject().put("ready", selfId).put("to", peer.id))
    }

    /** This device offers a DataChannel to the listening peer. */
    private fun connect(peerId: String) {
        val peer = peers[peerId] ?: return
        if (peer.link != null) return // already connecting
        val link = Link("probe:$selfId:$peerId", peer)
        peer.link = link
        watchCheckChannel(peer, Pipe(link.pc.createDataChannel("file", DataChannel.Init().apply { ordered = true }), ::post))
        peer.timer = scope.launch {
            delay(CONNECT_TIMEOUT_MS)
            if (peer.state == State.Checking) {
                settle(peer, State.Failed)
                // The listener would otherwise wait out its own, longer timeout.
                sendProbe(JSONObject().put("failed", selfId).put("to", peerId))
            }
        }
        scope.launch {
            try { link.offer(iceRestart = false) } catch (e: Exception) { Log.i(TAG, "offer failed", e) }
        }
    }

    /** The check's own channel: open means the link works, closed means it is gone. */
    private fun watchCheckChannel(peer: Peer, pipe: Pipe) {
        pipe.onClose = { lost(peer) }
        scope.launch { if (pipe.open.await()) settle(peer, State.Ok) }
    }

    private fun onRemoteChannel(link: Link, dc: DataChannel) {
        val label = dc.label()
        val pipe = Pipe(dc, ::post)
        when {
            label.startsWith(FILE_LABEL) && label.length > FILE_LABEL.length ->
                onIncoming(label.removePrefix(FILE_LABEL), pipe)
            peers[link.peer.id] === link.peer -> watchCheckChannel(link.peer, pipe)
            else -> pipe.close()
        }
    }

    private fun onState(link: Link, state: PeerConnection.PeerConnectionState) {
        val peer = link.peer
        if (peers[peer.id] !== peer || peer.link !== link) return
        when (state) {
            PeerConnection.PeerConnectionState.FAILED -> when {
                // Like croc: one retry with fresh candidates before giving up.
                peer.state == State.Checking && link.id.startsWith("probe:$selfId:") && !peer.restarted -> {
                    peer.restarted = true
                    scope.launch { try { link.offer(iceRestart = true) } catch (_: Exception) {} }
                }
                peer.state == State.Ok -> lost(peer)
                else -> {}
            }
            PeerConnection.PeerConnectionState.CLOSED -> lost(peer)
            // A network change only shows as "disconnected"; ICE takes 15-30 s to call it failed.
            PeerConnection.PeerConnectionState.DISCONNECTED -> if (peer.grace == null) {
                peer.grace = scope.launch { delay(DISCONNECT_GRACE_MS); lost(peer) }
            }
            PeerConnection.PeerConnectionState.CONNECTED -> { peer.grace?.cancel(); peer.grace = null }
            else -> {}
        }
    }

    private fun settle(peer: Peer, state: State) {
        if (peers[peer.id] !== peer || peer.state != State.Checking) return
        peer.state = state
        peer.timer?.cancel()
        if (state == State.Failed) peer.link?.close()
        Log.i(TAG, "check with ${peer.id}: $state")
        update()
    }

    /** A live link dropped: forget it and check again. */
    private fun lost(peer: Peer) {
        if (peers[peer.id] !== peer || peer.state != State.Ok) return
        Log.i(TAG, "direct connection to ${peer.id} lost, checking again")
        forget(peer.id)
        update()
        announce(fresh = true)
    }

    private fun isLive(peer: Peer) =
        peer.state == State.Ok && peer.link?.pc?.connectionState() == PeerConnection.PeerConnectionState.CONNECTED

    private fun forget(peerId: String) {
        val peer = peers.remove(peerId) ?: return
        peer.timer?.cancel()
        peer.grace?.cancel()
        peer.link?.close()
    }

    private fun announce(fresh: Boolean) =
        sendProbe(JSONObject().put("hello", selfId).apply { if (fresh) put("fresh", true) })

    private fun sendProbe(msg: JSONObject) = sendRtc(PROBE, msg.toString())

    private fun update() {
        val states = peers.values.map { it.state }
        summary = when {
            states.isEmpty() -> null
            State.Checking in states -> CHECKING_P2P
            states.all { it == State.Failed } -> "Relay only"
            State.Failed in states -> "P2P ready (${states.count { it == State.Ok }}/${states.size})"
            else -> "P2P ready"
        }
    }
}

/** Run one SdpObserver-style call as a suspend function. */
private suspend fun sdp(call: (SdpObserver) -> Unit): SessionDescription? =
    suspendCancellableCoroutine { cont ->
        call(object : SdpObserver {
            override fun onCreateSuccess(d: SessionDescription) { if (cont.isActive) cont.resume(d) }
            override fun onSetSuccess() { if (cont.isActive) cont.resume(null) }
            override fun onCreateFailure(error: String?) { if (cont.isActive) cont.resumeWithException(IllegalStateException(error)) }
            override fun onSetFailure(error: String?) { if (cont.isActive) cont.resumeWithException(IllegalStateException(error)) }
        })
    }

/**
 * Message size for files on [pc]: as large as the other side accepts (the
 * max-message-size in its SDP), up to 256 KB, like p2pChunkSize() in p2p.ts.
 * Fewer, larger messages cost less per byte. Without the attribute, 64 KB,
 * the default RFC 8841 sets.
 */
private fun chunkSizeFor(pc: PeerConnection): Int {
    val sdp = pc.remoteDescription?.description ?: return P2P_CHUNK_BYTES
    val max = Regex("a=max-message-size:([0-9]+)").find(sdp)?.groupValues?.get(1)?.toLongOrNull()
        ?: return P2P_CHUNK_BYTES
    // 0 means "no limit".
    if (max == 0L) return P2P_MAX_CHUNK_BYTES
    return max.coerceIn(16_384L, P2P_MAX_CHUNK_BYTES.toLong()).toInt()
}
