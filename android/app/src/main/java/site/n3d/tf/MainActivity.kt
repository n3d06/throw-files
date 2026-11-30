package site.n3d.tf

import android.app.Application
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.format.Formatter
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.Image
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.content.IntentCompat
import androidx.lifecycle.AndroidViewModel
import com.google.zxing.BarcodeFormat
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter

/** Outlives rotation, so the socket and transfers survive it. */
class MainViewModel(app: Application) : AndroidViewModel(app) {
    val client = ThrowClient(app)
    /** Files shared into the app, waiting for the user to press Send. */
    val shared = mutableStateListOf<Uri>()
    var sharedText by mutableStateOf("")
    override fun onCleared() = client.close()
}

class MainActivity : ComponentActivity() {
    private val vm: MainViewModel by viewModels()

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
            MaterialTheme(colorScheme = colors) { Screen(vm) }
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Screen(vm: MainViewModel) {
    val c = vm.client
    val snack = remember { SnackbarHostState() }
    LaunchedEffect(c.notice) {
        c.notice?.let { c.notice = null; snack.showSnackbar(it) }
    }
    Scaffold(
        topBar = {
            val scan = rememberLauncherForActivityResult(ScanContract()) { result ->
                val raw = result.contents ?: return@rememberLauncherForActivityResult // cancelled
                val fromLink = runCatching { Uri.parse(raw).getQueryParameter("channel") }.getOrNull()
                val code = ChannelCode.normalize(fromLink ?: raw)
                if (ChannelCode.isValid(code)) c.join(code) else c.notice = "That QR code is not a ThrowMyFile channel."
            }
            TopAppBar(
                title = { Text("ThrowMyFile") },
                actions = {
                    IconButton(onClick = {
                        scan.launch(ScanOptions()
                            .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                            .setPrompt("Scan a ThrowMyFile channel QR code")
                            .setBeepEnabled(false)
                            .setOrientationLocked(false))
                    }) {
                        Icon(painterResource(R.drawable.ic_qr_scan), contentDescription = "Scan QR code")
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
            if (c.transfers.isNotEmpty()) item { Heading("Transfers") }
            items(c.transfers, key = { it.id }) { TransferRow(c, it) }
            if (c.texts.isNotEmpty()) item { Heading("Text") }
            items(c.texts) { TextRow(it) }
        }
    }
}

@Composable
private fun Heading(text: String) =
    Text(text, style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(top = 8.dp))

@Composable
private fun ChannelCard(c: ThrowClient) {
    val ctx = LocalContext.current
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            val channel = c.channel
            if (channel == null) {
                var code by rememberSaveable { mutableStateOf("") }
                OutlinedTextField(
                    value = code,
                    onValueChange = { code = ChannelCode.normalize(it) },
                    label = { Text("Channel code") },
                    singleLine = true,
                    textStyle = MaterialTheme.typography.titleLarge.copy(fontFamily = FontFamily.Monospace),
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters),
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { c.join(code) }, enabled = ChannelCode.isValid(code)) { Text("Join") }
                    OutlinedButton(onClick = { c.join(ChannelCode.random()) }) { Text("New channel") }
                }
                Text(
                    "Use the same code on every device, or scan another device's QR code with the button at the top.",
                    style = MaterialTheme.typography.bodySmall,
                )
            } else {
                Text("Channel", style = MaterialTheme.typography.labelMedium)
                Text(channel, style = MaterialTheme.typography.headlineMedium, fontFamily = FontFamily.Monospace)
                var showQr by rememberSaveable { mutableStateOf(false) }
                if (showQr) {
                    val qr = remember(channel) { qrBitmap("$SITE/?channel=$channel") }
                    Image(
                        qr,
                        contentDescription = "QR code for channel $channel",
                        filterQuality = FilterQuality.None,
                        modifier = Modifier.size(220.dp).align(Alignment.CenterHorizontally),
                    )
                }
                Text(
                    when (c.conn) {
                        Conn.Open -> if (c.devices <= 1) "Connected · waiting for another device"
                        else "Connected · ${c.devices} devices"
                        Conn.Connecting -> "Connecting…"
                        Conn.Reconnecting -> "Reconnecting…"
                        Conn.Failed -> "Disconnected"
                        Conn.Idle -> ""
                    },
                    style = MaterialTheme.typography.bodyMedium,
                )
                c.p2p.summary?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (c.conn == Conn.Failed) Button(onClick = { c.retry() }) { Text("Retry") }
                    OutlinedButton(onClick = { showQr = !showQr }) { Text(if (showQr) "Hide QR" else "QR") }
                    OutlinedButton(onClick = {
                        val send = Intent(Intent.ACTION_SEND).setType("text/plain")
                            .putExtra(Intent.EXTRA_TEXT, "$SITE/?channel=$channel")
                        ctx.startActivity(Intent.createChooser(send, null))
                    }) { Text("Share link") }
                    TextButton(onClick = { c.leave() }) { Text("Leave") }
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
    val open = c.conn == Conn.Open
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (vm.shared.isNotEmpty()) {
                Text("${vm.shared.size} shared file(s) ready to send")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(enabled = open, onClick = { c.sendFiles(vm.shared.toList()); vm.shared.clear() }) {
                        Text("Send shared")
                    }
                    TextButton(onClick = { vm.shared.clear() }) { Text("Discard") }
                }
            }
            Button(enabled = open, onClick = { pick.launch(arrayOf("*/*")) }, modifier = Modifier.fillMaxWidth()) {
                Text("Choose files to send")
            }
            OutlinedTextField(
                value = vm.sharedText,
                onValueChange = { vm.sharedText = it.take(MAX_TEXT_CHARS) },
                label = { Text("Text or link") },
                maxLines = 5,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedButton(
                enabled = open && vm.sharedText.isNotBlank(),
                onClick = { c.sendText(vm.sharedText); vm.sharedText = "" },
            ) { Text("Send text") }
        }
    }
}

@Composable
private fun OfferCard(c: ThrowClient, o: Offer) {
    val ctx = LocalContext.current
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Incoming file", style = MaterialTheme.typography.labelMedium)
            Text(o.name, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(Formatter.formatShortFileSize(ctx, o.size), style = MaterialTheme.typography.bodySmall)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { c.accept(o) }) { Text("Accept") }
                OutlinedButton(onClick = { c.decline(o) }) { Text("Decline") }
            }
        }
    }
}

@Composable
private fun TransferRow(c: ThrowClient, t: Transfer) {
    val ctx = LocalContext.current
    Card(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    (if (t.outgoing) "↑ " else "↓ ") + t.name,
                    fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis,
                )
                if (t.active) LinearProgressIndicator(
                    progress = { if (t.size > 0) t.bytes.toFloat() / t.size else 0f },
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(
                    "${Formatter.formatShortFileSize(ctx, t.bytes)} / " +
                        "${Formatter.formatShortFileSize(ctx, t.size)} · ${t.status}",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            if (t.active) TextButton(onClick = { c.cancel(t) }) { Text("Cancel") }
            t.savedUri?.let { uri ->
                TextButton(onClick = {
                    try {
                        ctx.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, t.type)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                    } catch (e: ActivityNotFoundException) {
                        c.notice = "No app can open this file. It is in Downloads."
                    }
                }) { Text("Open") }
            }
        }
    }
}

/** Black-on-white QR code, one bitmap pixel per module; Image scales it up. */
private fun qrBitmap(text: String): ImageBitmap {
    val m = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, mapOf(EncodeHintType.MARGIN to 2))
    val px = IntArray(m.width * m.height) { if (m[it % m.width, it / m.width]) 0xFF000000.toInt() else -1 }
    return Bitmap.createBitmap(px, m.width, m.height, Bitmap.Config.ARGB_8888).asImageBitmap()
}

@Composable
private fun TextRow(m: TextMsg) {
    val clipboard = LocalClipboardManager.current
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Text(if (m.incoming) "Received" else "Sent", style = MaterialTheme.typography.labelMedium)
            SelectionContainer { Text(m.text, maxLines = 12, overflow = TextOverflow.Ellipsis) }
            TextButton(onClick = { clipboard.setText(AnnotatedString(m.text)) }) { Text("Copy") }
        }
    }
}
