package site.n3d.tf

import android.os.SystemClock
import android.util.Size
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.mlkit.vision.MlKitAnalyzer
import androidx.camera.view.CameraController
import androidx.camera.view.LifecycleCameraController
import androidx.camera.view.PreviewView
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateOffsetAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.FlashlightOff
import androidx.compose.material.icons.filled.FlashlightOn
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.google.mlkit.vision.barcode.BarcodeScanner
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.ZoomSuggestionOptions
import com.google.mlkit.vision.barcode.common.Barcode
import kotlin.math.min

/** How long the frame holds on a found code before the scanner closes. */
private const val HOLD_MS = 450L

/** Frames without the code shorter than this are a blur, not the code gone. */
private const val LOST_MS = 400L

/**
 * Full-screen QR scanner. The frame follows the code it sees: it springs from
 * the square in the middle onto the code's four corners, turns the brand
 * colour and hands the code to [onResult]. Codes [accept] turns down are
 * framed in red and scanning goes on. When a code is small or far, ML Kit
 * zooms the camera in by itself; pinch to zoom and tap to focus work too.
 */
@Composable
fun QrScanner(accept: (String) -> Boolean, onResult: (String) -> Unit, onClose: () -> Unit) {
    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
    ) { ScannerContent(accept, onResult, onClose) }
}

@Composable
private fun ScannerContent(accept: (String) -> Boolean, onResult: (String) -> Unit, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val haptics = LocalHapticFeedback.current
    val scheme = MaterialTheme.colorScheme
    val accepts by rememberUpdatedState(accept)
    val done by rememberUpdatedState(onResult)

    var corners by remember { mutableStateOf<List<Offset>?>(null) }
    var bad by remember { mutableStateOf(false) }
    var found by remember { mutableStateOf<String?>(null) }
    var hasTorch by remember { mutableStateOf(false) }
    var torch by remember { mutableStateOf(false) }

    val controller = remember {
        LifecycleCameraController(ctx).apply {
            // Preview is always on; no photos are taken.
            setEnabledUseCases(CameraController.IMAGE_ANALYSIS)
            // Above the default 640x480, so a code across the room still reads.
            imageAnalysisResolutionSelector = ResolutionSelector.Builder()
                .setResolutionStrategy(
                    ResolutionStrategy(Size(1280, 720), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
                )
                .build()
        }
    }

    DisposableEffect(owner) {
        val main = ContextCompat.getMainExecutor(ctx)
        var disposed = false
        var scanner: BarcodeScanner? = null
        var lastSeen = 0L
        var lastBad: String? = null
        controller.bindToLifecycle(owner)
        // Auto zoom needs the camera's top zoom ratio, known once it is open.
        controller.initializationFuture.addListener({
            if (disposed) return@addListener
            hasTorch = controller.cameraInfo?.hasFlashUnit() == true
            val options = BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            val maxZoom = controller.zoomState.value?.maxZoomRatio ?: 1f
            if (maxZoom > 1f) options.setZoomSuggestionOptions(
                ZoomSuggestionOptions.Builder { ratio -> controller.setZoomRatio(ratio); true }
                    .setMaxSupportedZoomRatio(maxZoom)
                    .build()
            )
            val s = BarcodeScanning.getClient(options.build()).also { scanner = it }
            // View-referenced: corners come in PreviewView pixels, already
            // rotated and scaled, so the overlay draws them as they are.
            controller.setImageAnalysisAnalyzer(main, MlKitAnalyzer(
                listOf(s), CameraController.COORDINATE_SYSTEM_VIEW_REFERENCED, main,
            ) { result ->
                if (found != null) return@MlKitAnalyzer
                val code = result.getValue(s)?.firstOrNull { it.rawValue != null && it.cornerPoints?.size == 4 }
                val now = SystemClock.uptimeMillis()
                if (code == null) {
                    if (now - lastSeen > LOST_MS) { corners = null; bad = false }
                    return@MlKitAnalyzer
                }
                lastSeen = now
                corners = code.cornerPoints!!.map { Offset(it.x.toFloat(), it.y.toFloat()) }
                val raw = code.rawValue!!
                if (accepts(raw)) {
                    bad = false
                    found = raw
                    controller.clearImageAnalysisAnalyzer()
                    haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                } else {
                    bad = true
                    if (raw != lastBad) { lastBad = raw; haptics.performHapticFeedback(HapticFeedbackType.Reject) }
                }
            })
        }, main)
        onDispose {
            disposed = true
            controller.clearImageAnalysisAnalyzer()
            controller.unbind()
            scanner?.close()
        }
    }

    // Let the frame land on the code before the scanner goes away.
    LaunchedEffect(found) {
        val raw = found ?: return@LaunchedEffect
        kotlinx.coroutines.delay(HOLD_MS)
        done(raw)
    }

    Box(Modifier.fillMaxSize().background(Color.Black)) {
        AndroidView(
            factory = { PreviewView(it).apply { this.controller = controller } },
            modifier = Modifier.fillMaxSize(),
        )
        Frame(
            corners = corners,
            color = when {
                found != null -> scheme.primary
                bad -> scheme.error
                else -> Color.White
            },
            filled = found != null,
            modifier = Modifier.fillMaxSize(),
        )
        Row(
            Modifier.fillMaxWidth().statusBarsPadding().padding(12.dp),
            horizontalArrangement = androidx.compose.foundation.layout.Arrangement.SpaceBetween,
        ) {
            FilledTonalIconButton(onClick = { haptics.performHapticFeedback(HapticFeedbackType.VirtualKey); onClose() }) {
                Icon(Icons.Filled.Close, contentDescription = "Close scanner")
            }
            if (hasTorch) FilledTonalIconButton(onClick = {
                haptics.performHapticFeedback(if (torch) HapticFeedbackType.ToggleOff else HapticFeedbackType.ToggleOn)
                torch = !torch
                controller.enableTorch(torch)
            }) {
                Icon(
                    if (torch) Icons.Filled.FlashlightOff else Icons.Filled.FlashlightOn,
                    contentDescription = if (torch) "Turn flashlight off" else "Turn flashlight on",
                )
            }
        }
        Surface(
            shape = CircleShape,
            color = Color.Black.copy(alpha = 0.55f),
            contentColor = Color.White,
            modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 48.dp),
        ) {
            Text(
                if (bad) "Not a ThrowFiles QR code" else "Point at the QR code on the other device",
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            )
        }
    }
}

/**
 * The viewfinder: four corner brackets with the rest of the picture dimmed.
 * With no [corners] it is a square in the middle; given a code's corners it
 * springs onto them, a little outside so the brackets don't cover the code.
 */
@Composable
private fun Frame(corners: List<Offset>?, color: Color, filled: Boolean, modifier: Modifier) {
    BoxWithConstraints(modifier) {
        val w = constraints.maxWidth.toFloat()
        val h = constraints.maxHeight.toFloat()
        val half = min(w, h) * 0.31f
        val mid = Offset(w / 2, h / 2)
        // Clockwise from top left, the same order ML Kit gives a code's corners.
        val idle = listOf(
            mid + Offset(-half, -half), mid + Offset(half, -half),
            mid + Offset(half, half), mid + Offset(-half, half),
        )
        val target = corners?.let { pts ->
            val centre = Offset(pts.sumOf { it.x.toDouble() }.toFloat() / 4, pts.sumOf { it.y.toDouble() }.toFloat() / 4)
            pts.map { centre + (it - centre) * 1.12f }
        } ?: idle
        val spec = spring<Offset>(dampingRatio = 0.72f, stiffness = Spring.StiffnessMediumLow)
        val p0 by animateOffsetAsState(target[0], spec, label = "corner0")
        val p1 by animateOffsetAsState(target[1], spec, label = "corner1")
        val p2 by animateOffsetAsState(target[2], spec, label = "corner2")
        val p3 by animateOffsetAsState(target[3], spec, label = "corner3")
        val tint by animateColorAsState(color, label = "frameColor")
        val fill by animateFloatAsState(if (filled) 0.22f else 0f, label = "frameFill")
        Canvas(Modifier.fillMaxSize()) {
            val p = listOf(p0, p1, p2, p3)
            val quad = Path().apply {
                moveTo(p[0].x, p[0].y)
                for (i in 1..3) lineTo(p[i].x, p[i].y)
                close()
            }
            val shade = Path().apply {
                fillType = PathFillType.EvenOdd
                addRect(Rect(Offset.Zero, size))
                addPath(quad)
            }
            drawPath(shade, Color.Black.copy(alpha = 0.45f))
            if (fill > 0f) drawPath(quad, tint.copy(alpha = fill))
            val stroke = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
            for (i in 0..3) {
                val a = p[i]
                val prev = p[(i + 3) % 4] - a
                val next = p[(i + 1) % 4] - a
                val len = min(32.dp.toPx(), min(prev.getDistance(), next.getDistance()) * 0.3f)
                if (len <= 0f) continue
                val bracket = Path().apply {
                    val s = a + prev / prev.getDistance() * len
                    val e = a + next / next.getDistance() * len
                    moveTo(s.x, s.y)
                    lineTo(a.x, a.y)
                    lineTo(e.x, e.y)
                }
                drawPath(bracket, tint, style = stroke)
            }
        }
    }
}
