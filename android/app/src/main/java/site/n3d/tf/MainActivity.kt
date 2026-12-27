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
import androidx.compose.foundation.layout.RowScope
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
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.QrCode2
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.SystemUpdate
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.launch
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
import androidx.compose.material3.ButtonGroup
import androidx.compose.material3.ButtonGroupDefaults
import androidx.compose.material3.ContainedLoadingIndicator
import androidx.compose.material3.FloatingActionButtonMenu
import androidx.compose.material3.FloatingActionButtonMenuItem
import androidx.compose.material3.HorizontalFloatingToolbar
import androidx.compose.material3.ToggleFloatingActionButton
import androidx.compose.material3.ToggleFloatingActionButtonDefaults.animateIcon
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.filled.TextFields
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
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialShapes
import androidx.compose.material3.Surface
import androidx.compose.material3.toShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.animation.AnimatedContent
import androidx.compose.material3.CardDefaults
import androidx.compose.animation.Crossfade
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.material3.LocalContentColor
import kotlinx.coroutines.delay
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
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
import androidx.compose.ui.hapticfeedback.HapticFeedback
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.mlkit.common.MlKitException
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MainViewModel(app: Application) : AndroidViewModel(app) {
    /** Lives in App, so leaving this screen doesn't drop the channel. */
    val client = (app as App).client
    /** Files shared into the app, waiting for the user to press Send. */
    val shared = mutableStateListOf<Uri>()
    var sharedText by mutableStateOf("")
    val updates = Updates(app)

    init {
        viewModelScope.launch { updates.check() }
    }
}

class MainActivity : ComponentActivity() {
    private val vm: MainViewModel by viewModels()

    override fun onStart() {
        super.onStart()
        (application as App).visible = true
    }

    override fun onStop() {
        (application as App).visible = false
        // The idle hour counts from when the user stops looking.
        vm.client.touch()
        super.onStop()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setUpSplash()
        if (savedInstanceState == null) {
            handle(intent)
            vm.client.rejoinLast()
        }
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

/**
 * An icon-only button; [label] is what screen readers announce, [feel] the
 * haptic it gives: a light tap by default, Confirm or Reject for actions
 * that say yes or no.
 */
@Composable
private fun Action(
    icon: ImageVector,
    label: String,
    enabled: Boolean = true,
    feel: HapticFeedbackType = HapticFeedbackType.VirtualKey,
    onClick: () -> Unit,
) {
    val haptics = LocalHapticFeedback.current
    IconButton(onClick = { haptics.performHapticFeedback(feel); onClick() }, shapes = IconButtonDefaults.shapes(), enabled = enabled) {
        Icon(icon, contentDescription = label)
    }
}

/** [onClick] with a haptic first, for buttons that aren't an [Action]. */
@Composable
private fun buzz(feel: HapticFeedbackType, onClick: () -> Unit): () -> Unit {
    val haptics = LocalHapticFeedback.current
    return { haptics.performHapticFeedback(feel); onClick() }
}

/** Shapes the logo cycles through while it doesn't know the connection state yet. */
private val BusyShapes = listOf(
    MaterialShapes.Cookie9Sided,
    MaterialShapes.Flower,
    MaterialShapes.Clover4Leaf,
    MaterialShapes.SoftBurst,
)

/** Whether the connection or the P2P check is still being worked out. */
private fun ThrowClient.busy() = channel != null && (
    conn == Conn.Connecting || conn == Conn.Reconnecting ||
        (conn == Conn.Open && devices > 1 && p2p.summary == CHECKING_P2P)
    )

/**
 * The app name with its mark: a send arrow in a cookie shape, "Throw" in the
 * brand colour. While [busy], the cookie keeps morphing into other shapes:
 * the logo is the loading indicator.
 */
@Composable
private fun Logo(busy: Boolean) {
    val scheme = MaterialTheme.colorScheme
    Box(Modifier.size(36.dp), contentAlignment = Alignment.Center) {
        Crossfade(busy, label = "logo") { morphing ->
            Box(Modifier.size(36.dp), contentAlignment = Alignment.Center) {
                // The indicator draws its shape at about 4/5 of its size: 46 dp gives a 36 dp shape.
                if (morphing) LoadingIndicator(Modifier.requiredSize(46.dp), color = scheme.primary, polygons = BusyShapes)
                else Box(Modifier.fillMaxSize().clip(MaterialShapes.Cookie9Sided.toShape()).background(scheme.primary))
            }
        }
        Icon(
            Icons.AutoMirrored.Filled.Send,
            contentDescription = null,
            tint = scheme.onPrimary,
            modifier = Modifier.size(18.dp),
        )
    }
    Spacer(Modifier.width(10.dp))
    Text(
        buildAnnotatedString {
            withStyle(SpanStyle(color = scheme.primary)) { append("Throw") }
            append("Files")
        },
        style = MaterialTheme.typography.titleLargeEmphasized,
    )
}

/** Fixed hues so they read the same in light and dark themes. */
private val P2pGreen = Color(0xFF34A853)
private val RelayAmber = Color(0xFFF9AB00)

/**
 * Connection and P2P state as a small pill: a coloured dot and one word.
 * While busy the logo animates instead. Tapping it while offline retries.
 */
@Composable
private fun RowScope.Status(c: ThrowClient) {
    if (c.channel == null) return
    val scheme = MaterialTheme.colorScheme
    val summary = c.p2p.summary
    val (dot, label) = when {
        c.conn == Conn.Connecting || c.conn == Conn.Reconnecting -> scheme.primary to "Connecting"
        c.conn == Conn.Failed -> scheme.error to "Offline"
        c.conn != Conn.Open -> return
        c.devices <= 1 -> scheme.outline to "Waiting"
        summary == CHECKING_P2P -> scheme.primary to "Checking"
        summary?.startsWith("P2P ready") == true -> P2pGreen to "P2P"
        else -> RelayAmber to "Relay"
    }
    val offline = c.conn == Conn.Failed
    Surface(
        shape = CircleShape,
        color = scheme.surfaceContainerHigh,
        // Takes only the room the title leaves; a long word is cut with "…", never pushed off screen.
        modifier = Modifier.weight(1f, fill = false).clickable(enabled = offline, onClickLabel = "Retry", onClick = buzz(HapticFeedbackType.VirtualKey) { c.retry() }),
    ) {
        Row(Modifier.padding(horizontal = 8.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).background(dot, CircleShape))
            Spacer(Modifier.width(6.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
            if (offline) {
                Spacer(Modifier.width(4.dp))
                Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
            }
        }
    }
}

/** Copies [text]; the icon turns into a check mark for a moment to show it worked. */
@Composable
private fun CopyButton(text: String, label: String) {
    val clipboard = LocalClipboardManager.current
    var copied by remember { mutableStateOf(false) }
    LaunchedEffect(copied) {
        if (copied) { delay(1500); copied = false }
    }
    IconButton(onClick = buzz(HapticFeedbackType.Confirm) { clipboard.setText(AnnotatedString(text)); copied = true }, shapes = IconButtonDefaults.shapes()) {
        AnimatedContent(
            copied,
            transitionSpec = { (scaleIn() + fadeIn()) togetherWith (scaleOut() + fadeOut()) },
            label = "copy",
        ) { done ->
            Icon(
                if (done) Icons.Filled.Check else Icons.Filled.ContentCopy,
                contentDescription = if (done) "Copied" else label,
                tint = if (done) MaterialTheme.colorScheme.primary else LocalContentColor.current,
            )
        }
    }
}


@Composable
private fun Screen(vm: MainViewModel) {
    val c = vm.client
    val ctx = LocalContext.current
    val focusManager = LocalFocusManager.current
    val snack = remember { SnackbarHostState() }
    // Events get a buzz too: a file offered, a batch finished, something failed.
    // Counts from before this screen opened are not replayed.
    val haptics = LocalHapticFeedback.current
    val seen = remember { intArrayOf(c.offerBuzz, c.doneBuzz, c.failBuzz) }
    LaunchedEffect(c.offerBuzz) {
        if (c.offerBuzz > seen[0]) haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        seen[0] = c.offerBuzz
    }
    LaunchedEffect(c.doneBuzz) {
        // Once for a whole batch, when its last file is done.
        if (c.doneBuzz > seen[1] && c.transfers.none { it.active }) haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        seen[1] = c.doneBuzz
    }
    LaunchedEffect(c.failBuzz) {
        if (c.failBuzz > seen[2]) haptics.performHapticFeedback(HapticFeedbackType.Reject)
        seen[2] = c.failBuzz
    }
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
    // Play services fetches the scanner on first use; ask for it now so the
    // first tap on Scan opens it instead of waiting for a download.
    LaunchedEffect(Unit) { prefetchScanner(ctx) }
    val channel = c.channel
    var showQr by rememberSaveable { mutableStateOf(false) }
    // Text shared into the app opens the text sheet straight away.
    var showText by rememberSaveable { mutableStateOf(vm.sharedText.isNotEmpty()) }
    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Logo(c.busy())
                        Spacer(Modifier.width(8.dp))
                        Status(c)
                    }
                },
                actions = {
                    Action(Icons.Filled.QrCodeScanner, "Scan QR code") {
                        scanQr(ctx, c, haptics)
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snack) },
    ) { pad ->
        // A tap on empty space closes the keyboard, as on any form.
        Box(Modifier.padding(pad).fillMaxSize().pointerInput(Unit) { detectTapGestures { focusManager.clearFocus() } }) {
            LazyColumn(
                Modifier.fillMaxSize(),
                // Room at the bottom so the toolbar and send button never cover the last item.
                contentPadding = PaddingValues(start = 16.dp, top = 16.dp, end = 16.dp, bottom = 112.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                vm.updates.available?.let { u -> item(key = "update") { UpdateCard(vm.updates, u, Modifier.animateItem()) } }
                item(key = "channel") { ChannelCard(c, Modifier.animateItem()) }
                if (channel != null && vm.shared.isNotEmpty()) item(key = "shared") { SharedCard(vm, Modifier.animateItem()) }
                items(c.offers, key = { "offer-" + it.id }) { OfferCard(c, it, Modifier.animateItem()) }
                items(c.transfers, key = { it.id }) { TransferRow(c, it, Modifier.animateItem()) }
                items(c.texts, key = { it.key }) { TextRow(it, Modifier.animateItem()) }
            }
            if (channel != null) HorizontalFloatingToolbar(
                expanded = true,
                modifier = Modifier.align(Alignment.BottomStart).padding(16.dp),
            ) {
                Action(Icons.Filled.QrCode2, "Show QR code") { showQr = true }
                Action(Icons.Filled.Share, "Share link") {
                    val send = Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TEXT, "$SITE/?channel=$channel")
                    ctx.startActivity(Intent.createChooser(send, null))
                }
                Action(Icons.AutoMirrored.Filled.Logout, "Leave channel", feel = HapticFeedbackType.Reject) { c.leave() }
            }
            // Here rather than Scaffold's FAB slot, which only takes touches inside the
            // button itself, so the menu's items above it could not be tapped.
            if (channel != null) SendMenu(c, Modifier.align(Alignment.BottomEnd)) { showText = true }
        }
    }
    if (showQr && channel != null) ModalBottomSheet(onDismissRequest = { showQr = false }) {
        val qr = remember(channel) { qrBitmap("$SITE/?channel=$channel") }
        // As wide as the sheet allows, with the same margin on every side.
        Image(
            qr,
            contentDescription = "QR code for channel $channel",
            filterQuality = FilterQuality.None,
            contentScale = ContentScale.FillWidth,
            modifier = Modifier.padding(start = 24.dp, end = 24.dp, bottom = 24.dp)
                .fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(24.dp)),
        )
        Spacer(Modifier.navigationBarsPadding())
    }
    if (showText && channel != null) ModalBottomSheet(onDismissRequest = { showText = false }) {
        val send = {
            c.sendText(vm.sharedText)
            vm.sharedText = ""
            showText = false
        }
        // Open with the keyboard up, ready to type.
        val focus = remember { FocusRequester() }
        LaunchedEffect(Unit) { focus.requestFocus() }
        OutlinedTextField(
            value = vm.sharedText,
            onValueChange = { vm.sharedText = it.take(MAX_TEXT_CHARS) },
            placeholder = { Text("Text or link") },
            maxLines = 6,
            trailingIcon = {
                Action(Icons.AutoMirrored.Filled.Send, "Send text", c.conn == Conn.Open && vm.sharedText.isNotBlank(), HapticFeedbackType.Confirm, send)
            },
            modifier = Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, bottom = 32.dp)
                .focusRequester(focus),
        )
    }
}

/**
 * The channel in a scanned QR code: a link with ?channel=, or the bare code.
 * Anything else is null, so the scanner skips other apps' QR codes instead of
 * reading six letters out of some unrelated URL.
 */
private fun hasPlayServices(ctx: Context) =
    GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(ctx) == ConnectionResult.SUCCESS

private fun scannerClient(ctx: Context) = GmsBarcodeScanning.getClient(
    ctx, GmsBarcodeScannerOptions.Builder()
        .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
        // Zooms in by itself on a code that is small or far away.
        .enableAutoZoom()
        .build(),
)

/** Downloads Google's scanner in the background, if it isn't on the phone yet. */
private fun prefetchScanner(ctx: Context) {
    if (!hasPlayServices(ctx)) return
    ModuleInstall.getClient(ctx).installModules(
        ModuleInstallRequest.newBuilder().addApi(scannerClient(ctx)).build()
    )
}

/**
 * Opens Google's QR scanner (Play services draws it; no camera permission
 * needed) and joins the channel it reads. Phones without Play services,
 * such as Chinese ROMs, are told the two ways that still work.
 */
private fun scanQr(ctx: Context, c: ThrowClient, haptics: HapticFeedback) {
    if (!hasPlayServices(ctx)) {
        c.notice = "No Google Play services: type the code, or scan with the camera app"
        return
    }
    scannerClient(ctx).startScan()
        .addOnSuccessListener { barcode ->
            val code = barcode.rawValue?.let(::channelFrom)
            if (code != null) {
                haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                c.join(code)
            } else {
                haptics.performHapticFeedback(HapticFeedbackType.Reject)
                c.notice = "Not a ThrowFiles QR code"
            }
        }
        .addOnFailureListener { e ->
            c.notice = if ((e as? MlKitException)?.errorCode == MlKitException.UNAVAILABLE)
                "The QR scanner is still downloading, try again in a moment"
            else "Couldn't open the QR scanner"
        }
}

private fun channelFrom(raw: String): String? {
    val text = raw.trim()
    val code = if ("://" in text) runCatching { Uri.parse(text).getQueryParameter("channel") }.getOrNull() ?: return null
    else text
    val norm = ChannelCode.normalize(code)
    return norm.takeIf { ChannelCode.isValid(it) && code.uppercase().filter(Char::isLetterOrDigit) == it }
}

/** The send button: opens into Photos, Files and Text. */
@Composable
private fun SendMenu(c: ThrowClient, modifier: Modifier, onText: () -> Unit) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    val haptics = LocalHapticFeedback.current
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) {
        if (it.isNotEmpty()) c.sendFiles(it)
    }
    // The system photo picker: gallery view, several at once, no storage permission.
    val pickMedia = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia()) {
        if (it.isNotEmpty()) c.sendFiles(it)
    }
    FloatingActionButtonMenu(
        expanded = expanded,
        modifier = modifier,
        button = {
            ToggleFloatingActionButton(checked = expanded, onCheckedChange = { haptics.performHapticFeedback(if (it) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff); expanded = it }) {
                val icon = if (checkedProgress > 0.5f) Icons.Filled.Close else Icons.AutoMirrored.Filled.Send
                Icon(
                    icon,
                    contentDescription = if (expanded) "Close" else "Send",
                    modifier = Modifier.animateIcon({ checkedProgress }),
                )
            }
        },
    ) {
        FloatingActionButtonMenuItem(
            onClick = buzz(HapticFeedbackType.VirtualKey) {
                expanded = false
                pickMedia.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageAndVideo))
            },
            icon = { Icon(Icons.Filled.Image, contentDescription = null) },
            text = { Text("Photos") },
        )
        FloatingActionButtonMenuItem(
            onClick = buzz(HapticFeedbackType.VirtualKey) { expanded = false; pick.launch(arrayOf("*/*")) },
            icon = { Icon(Icons.Filled.AttachFile, contentDescription = null) },
            text = { Text("Files") },
        )
        FloatingActionButtonMenuItem(
            onClick = buzz(HapticFeedbackType.VirtualKey) { expanded = false; onText() },
            icon = { Icon(Icons.Filled.TextFields, contentDescription = null) },
            text = { Text("Text") },
        )
    }
}

@Composable
private fun ChannelCard(c: ThrowClient, modifier: Modifier) {
    val channel = c.channel
    val clipboard = LocalClipboardManager.current
    val haptics = LocalHapticFeedback.current
    // On a channel, the whole card copies the code. A short buzz confirms it:
    // Android 12 and older show nothing on screen when something is copied.
    val copyOnTap = if (channel == null) Modifier else Modifier.clip(CardDefaults.shape)
        .clickable(onClickLabel = "Copy code") {
            clipboard.setText(AnnotatedString(channel))
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        }
    Card(modifier.fillMaxWidth().then(copyOnTap)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            if (channel == null) {
                var code by rememberSaveable { mutableStateOf("") }
                val joinTyped = buzz(HapticFeedbackType.Confirm) { c.join(code) }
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
                        keyboardActions = KeyboardActions(onGo = { if (ChannelCode.isValid(code)) joinTyped() }),
                        trailingIcon = {
                            Action(Icons.AutoMirrored.Filled.ArrowForward, "Join", ChannelCode.isValid(code), HapticFeedbackType.Confirm) {
                                c.join(code)
                            }
                        },
                        modifier = Modifier.weight(1f),
                    )
                    Spacer(Modifier.width(8.dp))
                    FilledTonalIconButton(shapes = IconButtonDefaults.shapes(), onClick = buzz(HapticFeedbackType.Confirm) { c.join(ChannelCode.random()) }) {
                        Icon(Icons.Filled.Add, contentDescription = "New channel")
                    }
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        channel,
                        style = MaterialTheme.typography.headlineLargeEmphasized,
                        fontFamily = FontFamily.Monospace,
                    )
                    Spacer(Modifier.weight(1f))
                    if (c.conn == Conn.Open) {
                        Icon(
                            Icons.Filled.Group,
                            contentDescription = "Devices on this channel",
                            modifier = Modifier.size(20.dp),
                        )
                        Spacer(Modifier.width(4.dp))
                        Text("${c.devices}", style = MaterialTheme.typography.titleMedium)
                    }
                }
            }
        }
    }
}

/** Files shared into the app from another app, waiting to be sent. */
/** A newer version is out: download it, or hide the card until the next one. */
@Composable
private fun UpdateCard(updates: Updates, u: Update, modifier: Modifier) {
    val ctx = LocalContext.current
    val download = buzz(HapticFeedbackType.Confirm) {
        // The browser downloads the APK; opening it from there installs the update.
        try {
            ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u.url)))
        } catch (_: ActivityNotFoundException) {
        }
    }
    Card(
        modifier.fillMaxWidth().clip(CardDefaults.shape).clickable(onClickLabel = "Download update", onClick = download),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.SystemUpdate, contentDescription = null)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("ThrowFiles ${u.version} is out", fontWeight = FontWeight.Medium)
                Text("Tap to download", style = MaterialTheme.typography.bodySmall)
            }
            Action(Icons.Filled.Close, "Hide update", feel = HapticFeedbackType.Reject) { updates.dismiss() }
        }
    }
}

@Composable
private fun SharedCard(vm: MainViewModel, modifier: Modifier) {
    val c = vm.client
    Card(modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("${vm.shared.size} shared", Modifier.weight(1f))
            Action(Icons.Filled.Close, "Discard shared files", feel = HapticFeedbackType.Reject) { vm.shared.clear() }
            FilledIconButton(
                shapes = IconButtonDefaults.shapes(),
                enabled = c.conn == Conn.Open,
                onClick = buzz(HapticFeedbackType.Confirm) { c.sendFiles(vm.shared.toList()); vm.shared.clear() },
            ) { Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send shared files") }
        }
    }
}

@Composable
private fun OfferCard(c: ThrowClient, o: Offer, modifier: Modifier) {
    val ctx = LocalContext.current
    Card(modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Download, contentDescription = "Incoming file")
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                val b = o.batch
                Text(if (b != null) "${b.count} files" else o.name, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(Formatter.formatShortFileSize(ctx, b?.size ?: o.size), style = MaterialTheme.typography.bodySmall)
            }
            // A pressed button widens and its neighbour gives way.
            ButtonGroup(
                overflowIndicator = { ButtonGroupDefaults.OverflowIndicator(it) },
                modifier = Modifier.width(120.dp),
            ) {
                customItem(
                    buttonGroupContent = {
                        val press = remember { MutableInteractionSource() }
                        OutlinedIconButton(
                            onClick = buzz(HapticFeedbackType.Reject) { c.decline(o) },
                            shapes = IconButtonDefaults.shapes(),
                            interactionSource = press,
                            modifier = Modifier.weight(1f).animateWidth(press),
                        ) { Icon(Icons.Filled.Close, contentDescription = "Decline") }
                    },
                    menuContent = {},
                )
                customItem(
                    buttonGroupContent = {
                        val press = remember { MutableInteractionSource() }
                        FilledIconButton(
                            onClick = buzz(HapticFeedbackType.Confirm) { c.accept(o) },
                            shapes = IconButtonDefaults.shapes(),
                            interactionSource = press,
                            modifier = Modifier.weight(1f).animateWidth(press),
                        ) { Icon(Icons.Filled.Check, contentDescription = "Accept") }
                    },
                    menuContent = {},
                )
            }
        }
    }
}

@Composable
private fun TransferRow(c: ThrowClient, t: Transfer, modifier: Modifier) {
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
    Card(modifier.fillMaxWidth()) {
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
                if (t.active) Action(Icons.Filled.Close, "Cancel", feel = HapticFeedbackType.Reject) { c.cancel(t) }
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
                            .clickable(onClick = buzz(HapticFeedbackType.VirtualKey) { open(uri) }),
                    )
                }
            }
        }
    }
}

@Composable
private fun TextRow(m: TextMsg, modifier: Modifier) {
    Card(modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (m.incoming) Icons.Filled.Download else Icons.Filled.Upload,
                contentDescription = if (m.incoming) "Received text" else "Sent text",
            )
            Spacer(Modifier.width(12.dp))
            // A line break left at the end would show as an empty line and push the text off centre.
            SelectionContainer(Modifier.weight(1f)) { Text(m.text.trimEnd(), maxLines = 12, overflow = TextOverflow.Ellipsis) }
            CopyButton(m.text, "Copy text")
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
