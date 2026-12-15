package com.focus.launcher

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.BlurredEdgeTreatment
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

/**
 * Frosted glass. Compose cannot sample the pixels behind a view, so each glass panel redraws the
 * wallpaper itself, positioned exactly where the panel sits on screen, and blurs that copy. On
 * Android 12+ this is a true frosted pane; on older phones (no RenderEffect) it degrades to a
 * translucent tint with the same rim and shadow.
 */
class GlassBackdrop(val settings: LauncherSettings, val size: IntSize)

val LocalGlassBackdrop = staticCompositionLocalOf<GlassBackdrop?> { null }

private val canBlur: Boolean get() = Build.VERSION.SDK_INT >= 31

/** Full-screen container that tells the glass inside it what lies behind. */
@Composable
fun GlassHost(settings: LauncherSettings, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    var size by remember { mutableStateOf(IntSize.Zero) }
    Box(modifier.onSizeChanged { size = it }) {
        CompositionLocalProvider(LocalGlassBackdrop provides GlassBackdrop(settings, size)) { content() }
    }
}

/** The wallpaper behind everything, blurred and darkened: the ground for the pause and the wall. */
@Composable
fun FrostedGround(settings: LauncherSettings, scrim: Float = 0.66f) {
    // Without blur (Android 11 and older) the wallpaper would show through sharp, so the frost
    // gets thicker there: text on top must stay readable either way.
    val frost = if (canBlur) scrim else (scrim + 0.22f).coerceAtMost(0.94f)
    Box(Modifier.fillMaxSize().background(Ink))
    if (settings.wallpaperMode != WallpaperMode.SYSTEM) {
        Box(Modifier.fillMaxSize().then(if (canBlur) Modifier.blur(36.dp, BlurredEdgeTreatment.Rectangle) else Modifier)) {
            WallpaperLayer(settings, Modifier.fillMaxSize())
        }
    }
    Box(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Ink.copy(alpha = frost - 0.06f), Ink.copy(alpha = (frost + 0.14f).coerceAtMost(0.96f)))))
    )
}

/**
 * A pane of frosted glass in [shape]. [onLight] means the text on it is dark, so the frost is
 * milkier; otherwise it is a smoky pane that keeps light text readable.
 */
@Composable
fun Glass(
    shape: Shape,
    modifier: Modifier = Modifier,
    onLight: Boolean = false,
    blurRadius: Dp = 26.dp,
    content: @Composable BoxScope.() -> Unit,
) {
    val backdrop = LocalGlassBackdrop.current
    val density = LocalDensity.current
    var origin by remember { mutableStateOf(Offset.Zero) }
    val frostTop = if (onLight) Color.White.copy(alpha = 0.52f) else Color.White.copy(alpha = 0.13f)
    val frostBottom = if (onLight) Color.White.copy(alpha = 0.36f) else Color.White.copy(alpha = 0.05f)
    val smoke = if (onLight) Color.Transparent else Ink.copy(alpha = 0.22f)

    Box(
        modifier
            .shadow(elevation = 20.dp, shape = shape, ambientColor = Color.Black, spotColor = Color.Black)
            .clip(shape)
            .onGloballyPositioned { origin = it.positionInRoot() }
    ) {
        // 1. What is behind the pane, blurred.
        val canSample = backdrop != null && backdrop.size != IntSize.Zero && canBlur &&
            backdrop.settings.wallpaperMode != WallpaperMode.SYSTEM
        if (canSample) {
            val w = with(density) { backdrop!!.size.width.toDp() }
            val h = with(density) { backdrop.size.height.toDp() }
            Box(Modifier.matchParentSize()) {
                Box(
                    Modifier
                        .wrapContentSize(Alignment.TopStart, unbounded = true)
                        .offset { IntOffset(-origin.x.roundToInt(), -origin.y.roundToInt()) }
                        .requiredSize(w, h)
                        .blur(blurRadius, BlurredEdgeTreatment.Rectangle)
                ) { WallpaperLayer(backdrop.settings, Modifier.fillMaxSize()) }
            }
        }
        // 2. Frost: a smoky base, then milky light that is brightest at the top.
        Box(Modifier.matchParentSize().background(smoke))
        Box(Modifier.matchParentSize().background(Brush.verticalGradient(listOf(frostTop, frostBottom))))
        // 3. The rim: light catching the pane's top edge, fading toward the bottom.
        Box(
            Modifier
                .matchParentSize()
                .border(
                    1.dp,
                    Brush.verticalGradient(listOf(Color.White.copy(alpha = if (onLight) 0.7f else 0.32f), Color.White.copy(alpha = 0.04f))),
                    shape,
                )
        )
        content()
    }
}
