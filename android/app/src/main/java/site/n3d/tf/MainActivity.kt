@file:OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)

package site.n3d.tf

import android.Manifest
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.format.Formatter
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.QrCode2
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LinearWavyProgressIndicator
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialExpressiveTheme
import androidx.compose.material3.MotionScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import androidx.lifecycle.AndroidViewModel
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MainViewModel(app: Application) : AndroidViewModel(app) {
    /** Lives in App, so leaving this screen doesn't drop the channel. */
    val client = (app as App).client
    /** Files shared into the app, waiting for the user to press Send. */
    val shared = mutableStateListOf<Uri>()
    var sharedText by mutableStateOf("")
}

class MainActivity : ComponentActivity() {
    private val vm: MainViewModel by viewModels()

    override fun onStart() {
        super.onStart()
        (application as App).visible = true
    }

    override fun onStop() {
        (application as App).visible = false
        super.onStop()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) handle(intent)
        setContent {
            val dark = isSystemInDarkTheme()
            val colors = when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
                    if (dark) dynamicDarkColorScheme(this) else dynamicLightColorScheme(this)
                dark -> darkColorScheme()
                else -> lightColorScheme()
            }
            MaterialExpressiveTheme(colorScheme = colors, motionScheme = MotionScheme.expressive()) { Screen(vm) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    private fun handle(intent: Intent) {
        when (intent.action) {
            Intent.ACTION_VIEW -> intent.data?.getQueryParameter("channel")
                ?.let(ChannelCode::normalize)?.let(vm.client::join)
            Intent.ACTION_SEND -> {
                val uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
                if (uri != null) vm.shared.add(uri)
                else intent.getStringExtra(Intent.EXTRA_TEXT)?.let { vm.sharedText = it }
            }
            Intent.ACTION_SEND_MULTIPLE ->
                IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
                    ?.let(vm.shared::addAll)
        }
    }
}

/** An icon-only button; [label] is what screen readers announce. */
@Composable
private fun Action(icon: ImageVector, label: String, enabled: Boolean = true, onClick: () -> Unit) =
    IconButton(onClick = onClick, shapes = IconButtonDefaults.shapes(), enabled = enabled) {
        Icon(icon, contentDescription = label)
    }


@Composable
private fun Screen(vm: MainViewModel) {
    val c = vm.client
    val ctx = LocalContext.current
    val snack = remember { SnackbarHostState() }
    LaunchedEffect(c.notice) {
        c.notice?.let { c.notice = null; snack.showSnackbar(it) }
    }
    // Notifications show the background connection and incoming files (Android 13+ asks).
    val askNotify = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        // The service's notification was posted before this and stays hidden; post it again.
        if (granted) c.channel?.let { ConnectionService.start(ctx, it) }
    }
    LaunchedEffect(c.channel) {
        if (c.channel != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) askNotify.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
    val scan = rememberLauncherForActivityResult(ScanContract()) { result ->
        val raw = result.contents ?: return@rememberLauncherForActivityResult // cancelled
        val fromLink = runCatching { Uri.parse(raw).getQueryParameter("channel") }.getOrNull()
        val code = ChannelCode.normalize(fromLink ?: raw)
        if (ChannelCode.isValid(code)) c.join(code) else c.notice = "Not a ThrowMyFile QR code"
    }
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("ThrowMyFile") },
                actions = {
                    Action(Icons.Filled.QrCodeScanner, "Scan QR code") {
                        scan.launch(ScanOptions()
                            .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                            .setPrompt("")
                            .setBeepEnabled(false)
                            .setOrientationLocked(false))
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snack) },
    ) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item { ChannelCard(c) }
            if (c.channel != null) item { SendCard(vm) }
            items(c.offers, key = { "offer-" + it.id }) { OfferCard(c, it) }
            items(c.transfers, key = { it.id }) { TransferRow(c, it) }
            items(c.texts) { TextRow(it) }
        }
    }
}


@Composable
private fun ChannelCard(c: ThrowClient) {
    val ctx = LocalContext.current
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            val channel = c.channel
            if (channel == null) {
                var code by rememberSaveable { mutableStateOf("") }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = code,
                        onValueChange = { code = ChannelCode.normalize(it) },
                        label = { Text("Channel code") },
                        singleLine = true,
                        textStyle = MaterialTheme.typography.titleLarge.copy(fontFamily = FontFamily.Monospace),
                        keyboardOptions = KeyboardOptions(
                            capitalization = KeyboardCapitalization.Characters, imeAction = ImeAction.Go,
                        ),
                        keyboardActions = KeyboardActions(onGo = { if (ChannelCode.isValid(code)) c.join(code) }),
                        trailingIcon = {
                            Action(Icons.AutoMirrored.Filled.ArrowForward, "Join", ChannelCode.isValid(code)) {
                                c.join(code)
                            }
                        },
                        modifier = Modifier.weight(1f),
                    )
                    Spacer(Modifier.width(8.dp))
                    FilledTonalIconButton(shapes = IconButtonDefaults.shapes(), onClick = { c.join(ChannelCode.random()) }) {
                        Icon(Icons.Filled.Add, contentDescription = "New channel")
                    }
                }
            } else {
                val clipboard = LocalClipboardManager.current
                var showQr by rememberSaveable { mutableStateOf(false) }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(channel, style = MaterialTheme.typography.headlineMedium, fontFamily = FontFamily.Monospace)
                    Action(Icons.Filled.ContentCopy, "Copy code") {
                        clipboard.setText(AnnotatedString(channel))
                        c.notice = "Copied"
                    }
                    Spacer(Modifier.weight(1f))
                    Action(Icons.Filled.QrCode2, "Show QR code") { showQr = true }
                    Action(Icons.Filled.Share, "Share link") {
                        val send = Intent(Intent.ACTION_SEND).setType("text/plain")
                            .putExtra(Intent.EXTRA_TEXT, "$SITE/?channel=$channel")
                        ctx.startActivity(Intent.createChooser(send, null))
                    }
                    Action(Icons.AutoMirrored.Filled.Logout, "Leave channel") { c.leave() }
                }
                if (showQr) ModalBottomSheet(onDismissRequest = { showQr = false }) {
                    val qr = remember(channel) { qrBitmap("$SITE/?channel=$channel") }
                    Image(
                        qr,
                        contentDescription = "QR code for channel $channel",
                        filterQuality = FilterQuality.None,
                        modifier = Modifier.size(280.dp).padding(bottom = 24.dp).align(Alignment.CenterHorizontally),
                    )
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    val status = when (c.conn) {
                        Conn.Open -> listOfNotNull(
                            if (c.devices <= 1) "Waiting for others" else "${c.devices} devices",
                            c.p2p.summary,
                        ).joinToString(" · ")
                        Conn.Connecting -> "Connecting…"
                        Conn.Reconnecting -> "Reconnecting…"
                        Conn.Failed -> "Disconnected"
                        Conn.Idle -> ""
                    }
                    Text(status, style = MaterialTheme.typography.bodyMedium)
                    if (c.conn == Conn.Failed) Action(Icons.Filled.Refresh, "Retry") { c.retry() }
                }
            }
        }
    }
}

@Composable
private fun SendCard(vm: MainViewModel) {
    val c = vm.client
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) {
        if (it.isNotEmpty()) c.sendFiles(it)
    }
    // The system photo picker: gallery view, several at once, no storage permission.
    val pickMedia = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia()) {
        if (it.isNotEmpty()) c.sendFiles(it)
    }
    val open = c.conn == Conn.Open
    val sendText = { c.sendText(vm.sharedText); vm.sharedText = "" }
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (vm.shared.isNotEmpty()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("${vm.shared.size} shared", Modifier.weight(1f))
                    FilledIconButton(shapes = IconButtonDefaults.shapes(), enabled = open, onClick = { c.sendFiles(vm.shared.toList()); vm.shared.clear() }) {
                        Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send shared files")
                    }
                    Action(Icons.Filled.Close, "Discard shared files") { vm.shared.clear() }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    shapes = ButtonDefaults.shapes(),
                    enabled = open,
                    onClick = { pickMedia.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageAndVideo)) },
                    contentPadding = ButtonDefaults.ButtonWithIconContentPadding,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Filled.Image, contentDescription = null, Modifier.size(ButtonDefaults.IconSize))
                    Spacer(Modifier.width(ButtonDefaults.IconSpacing))
                    Text("Photos")
                }
                Button(
                    shapes = ButtonDefaults.shapes(),
                    enabled = open,
                    onClick = { pick.launch(arrayOf("*/*")) },
                    contentPadding = ButtonDefaults.ButtonWithIconContentPadding,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Filled.AttachFile, contentDescription = null, Modifier.size(ButtonDefaults.IconSize))
                    Spacer(Modifier.width(ButtonDefaults.IconSpacing))
                    Text("Files")
                }
            }
            OutlinedTextField(
                value = vm.sharedText,
                onValueChange = { vm.sharedText = it.take(MAX_TEXT_CHARS) },
                placeholder = { Text("Text or link") },
                maxLines = 5,
                trailingIcon = {
                    Action(Icons.AutoMirrored.Filled.Send, "Send text", open && vm.sharedText.isNotBlank(), sendText)
                },
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun OfferCard(c: ThrowClient, o: Offer) {
    val ctx = LocalContext.current
    Card(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Download, contentDescription = "Incoming file")
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(o.name, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(Formatter.formatShortFileSize(ctx, o.size), style = MaterialTheme.typography.bodySmall)
            }
            OutlinedIconButton(shapes = IconButtonDefaults.shapes(), onClick = { c.decline(o) }) { Icon(Icons.Filled.Close, contentDescription = "Decline") }
            FilledIconButton(shapes = IconButtonDefaults.shapes(), onClick = { c.accept(o) }) { Icon(Icons.Filled.Check, contentDescription = "Accept") }
        }
    }
}

@Composable
private fun TransferRow(c: ThrowClient, t: Transfer) {
    val ctx = LocalContext.current
    val open = { uri: Uri ->
        try {
            ctx.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, t.type)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
        } catch (e: ActivityNotFoundException) {
            c.notice = "No app can open this file. It is in Downloads."
        }
    }
    val size = { b: Long -> Formatter.formatShortFileSize(ctx, b) }
    Card(Modifier.fillMaxWidth()) {
        Column {
            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                // Waiting for an answer or the first byte: the morphing loading shape.
                if (t.active && t.bytes == 0L) LoadingIndicator(Modifier.size(24.dp))
                else Icon(
                    if (t.outgoing) Icons.Filled.Upload else Icons.Filled.Download,
                    contentDescription = if (t.outgoing) "Sent" else "Received",
                )
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(t.name, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    if (t.active && t.bytes > 0) LinearWavyProgressIndicator(
                        progress = { if (t.size > 0) t.bytes.toFloat() / t.size else 0f },
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Text(
                        (if (t.active) "${size(t.bytes)} / ${size(t.size)}" else size(t.size)) + " · ${t.status}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                if (t.active) Action(Icons.Filled.Close, "Cancel") { c.cancel(t) }
                t.savedUri?.let { uri -> Action(Icons.AutoMirrored.Filled.OpenInNew, "Open") { open(uri) } }
            }
            val uri = t.savedUri
            if (uri != null && isPreviewableImage(t.type, t.size)) {
                val preview by produceState<ImageBitmap?>(null, uri) { value = loadPreview(ctx, uri) }
                preview?.let {
                    Image(
                        it,
                        contentDescription = t.name,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxWidth().heightIn(max = 280.dp)
                            .padding(start = 16.dp, end = 16.dp, bottom = 16.dp)
                            .clickable { open(uri) },
                    )
                }
            }
        }
    }
}

@Composable
private fun TextRow(m: TextMsg) {
    val clipboard = LocalClipboardManager.current
    Card(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (m.incoming) Icons.Filled.Download else Icons.Filled.Upload,
                contentDescription = if (m.incoming) "Received text" else "Sent text",
            )
            Spacer(Modifier.width(12.dp))
            SelectionContainer(Modifier.weight(1f)) { Text(m.text, maxLines = 12, overflow = TextOverflow.Ellipsis) }
            Action(Icons.Filled.ContentCopy, "Copy text") { clipboard.setText(AnnotatedString(m.text)) }
        }
    }
}

/** Same limit as the web client's MAX_PREVIEW_BYTES. */
private const val MAX_PREVIEW_BYTES = 50L * 1024 * 1024

/** The sender's type is only a claim; a file that doesn't decode just shows no preview. */
private fun isPreviewableImage(type: String, size: Long) =
    type.startsWith("image/") && type != "image/svg+xml" && size in 1..MAX_PREVIEW_BYTES

/** Decode a received image scaled down to about 1024 px, off the main thread. */
private suspend fun loadPreview(ctx: Context, uri: Uri): ImageBitmap? = withContext(Dispatchers.IO) {
    runCatching {
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(ctx.contentResolver, uri)) { decoder, info, _ ->
            decoder.setTargetSampleSize(maxOf(1, maxOf(info.size.width, info.size.height) / 1024))
        }.asImageBitmap()
    }.getOrNull()
}

/** Black-on-white QR code, one bitmap pixel per module; Image scales it up. */
private fun qrBitmap(text: String): ImageBitmap {
    val m = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, mapOf(EncodeHintType.MARGIN to 2))
    val px = IntArray(m.width * m.height) { if (m[it % m.width, it / m.width]) 0xFF000000.toInt() else -1 }
    return Bitmap.createBitmap(px, m.width, m.height, Bitmap.Config.ARGB_8888).asImageBitmap()
}
