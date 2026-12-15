package com.focus.launcher

import android.os.Process
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.graphics.Color
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.LocalDateTime

/**
 * Renders every screen with fake apps so the design can be reviewed without a phone.
 * PNGs land in app/build/screens/ (CI copies them to FocusLauncher/screenshots/).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
class ScreenshotTest {

    @get:Rule
    val compose = createAndroidComposeRule<ComponentActivity>()

    private val now = LocalDateTime.of(2026, 11, 4, 9, 41, 12)

    private val apps: List<AppEntry> by lazy {
        val me = Process.myUserHandle()
        fun app(label: String, pkg: String, kind: AppKind = AppKind.OTHER, clone: Boolean = false) =
            AppEntry(
                key = "$pkg/.Main" + if (clone) "@10" else "",
                pkg = pkg, cls = ".Main", label = label, kind = kind, user = me, isClone = clone,
            )
        listOf(
            app("Phone", "com.android.dialer"),
            app("Messages", "com.google.android.apps.messaging"),
            app("WhatsApp", "com.whatsapp"),
            app("WhatsApp (2)", "com.whatsapp", clone = true),
            app("Camera", "com.android.camera"),
            app("Maps", "com.google.android.apps.maps"),
            app("Calendar", "com.google.android.calendar"),
            app("Gmail", "com.google.android.gm"),
            app("Bank", "com.bank.app"),
            app("Notes", "com.notes"),
            app("Spotify", "com.spotify.music"),
            app("Instagram", "com.instagram.android", AppKind.SOCIAL),
            app("Amazon Shopping", "in.amazon.mShop.android.shopping", AppKind.SHOPPING),
            app("Flipkart", "com.flipkart.android", AppKind.SHOPPING),
            app("Chrome", "com.android.chrome", AppKind.BROWSER),
            app("YouTube", "com.google.android.youtube", AppKind.SOCIAL),
            app("Settings", "com.android.settings"),
        ).sortedBy { it.label.lowercase() }
    }

    private fun settings(block: LauncherSettings.() -> Unit = {}): LauncherSettings =
        LauncherSettings(compose.activity).apply {
            setupDone = true
            onboardingSeen = true
            essentials = listOf("Phone", "Messages", "WhatsApp", "WhatsApp (2)", "Camera", "Maps").map { label ->
                apps.first { it.label == label }.key
            }
            distracting = apps.filter { it.kind.isDistracting }.map { it.pkg }.toSet()
            wallpaperMode = WallpaperMode.COLOR
            wallpaperColor = 0xFF0E1A1F.toInt()
            wallpaperColor2 = 0xFF2B4C59.toInt()
            dim = 0.1f
            showScreenTime = true
            nightHours = false
            block()
        }

    private fun shot(name: String, content: @Composable () -> Unit) {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { content() }
            }
        }
        compose.mainClock.advanceTimeBy(1_200)
        compose.onRoot().captureRoboImage("build/screens/$name.png")
    }

    @Composable
    private fun HomeScreenHost(s: LauncherSettings, isDefault: Boolean) {
        HomeScreen(
            settings = s, apps = apps, screenTimeMs = 2 * 3_600_000L + 14 * 60_000L,
            isDefault = isDefault, onMakeDefault = {}, onOpen = {}, onOpenWall = {}, onOpenSettings = {},
        )
    }

    @Test fun home_default() {
        val s = settings { homeNote = "Read, don't scroll." }
        s.recordResisted(); s.recordResisted()
        shot("01_home_default") { HomeScreenHost(s, true) }
    }

    @Test fun home_world_clocks() {
        val s = settings {
            worldClocks = listOf("Europe/London", "America/New_York")
            clockFont = FontChoice.SATISFY; textFont = FontChoice.SATISFY
            homeNote = "Trust the Process.....!!!!"; homeColumns = 2
            essentials = apps.map { it.key }
            wallpaperColor = 0xFF000000.toInt(); wallpaperColor2 = 0xFF000000.toInt(); dim = 0f
        }
        s.recordResisted(); s.recordResisted(); s.recordResisted(); s.recordResisted()
        shot("01b_home_world_clocks") { HomeScreenHost(s, true) }
    }

    /** A synthetic photo (dusk sky, sun, hills) so glass panes have real detail to blur. */
    private fun photoWallpaper(s: LauncherSettings) {
        val w = 1080; val h = 2340
        val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(bmp)
        val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        p.shader = android.graphics.LinearGradient(0f, 0f, 0f, h.toFloat(),
            intArrayOf(0xFF1B2A5C.toInt(), 0xFF7A3E6B.toInt(), 0xFFE58A4E.toInt()), floatArrayOf(0f, 0.55f, 1f),
            android.graphics.Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.shader = null
        p.color = 0xFFFFD08A.toInt(); c.drawCircle(760f, 1450f, 210f, p)
        p.color = 0xFF2A1E3A.toInt(); c.drawCircle(200f, 2300f, 700f, p)
        p.color = 0xFF3B2546.toInt(); c.drawCircle(1000f, 2450f, 650f, p)
        p.color = 0xFFFFFFFF.toInt()
        listOf(120 to 200, 400 to 120, 900 to 300, 650 to 520, 220 to 700, 980 to 860).forEach { (x, y) -> c.drawCircle(x.toFloat(), y.toFloat(), 4f, p) }
        Media.wallpaperFile(compose.activity).outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        s.wallpaperMode = WallpaperMode.PHOTO
        s.wallpaperVersion = s.wallpaperVersion + 1
        s.dim = 0.15f
    }

    @Test fun home_glass_photo() {
        val s = settings {
            worldClocks = listOf("Europe/London", "America/New_York")
            clockFont = FontChoice.SATISFY; textFont = FontChoice.SATISFY
            homeNote = "Trust the Process"; homeColumns = 2
        }
        photoWallpaper(s)
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) { FocusTheme { HomeScreenHost(s, true) } }
        }
        // Let the wallpaper decode on the IO dispatcher, then settle.
        Thread.sleep(800)
        compose.mainClock.advanceTimeBy(1_200)
        compose.onRoot().captureRoboImage("build/screens/01c_home_glass_photo.png")
    }

    @Test fun pause_glass_photo() {
        val s = settings { pauseSeconds = 15 }
        photoWallpaper(s)
        s.recordOpen("com.instagram.android")
        val app = apps.first { it.label == "Instagram" }
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) { FocusTheme { PauseScreen(app, s, onProceed = { _, _ -> }, onCancel = {}) } }
        }
        Thread.sleep(800)
        compose.mainClock.advanceTimeBy(6_000)
        compose.onRoot().captureRoboImage("build/screens/09d_pause_glass_photo.png")
    }

    @Test fun home_words_serif() {
        val s = settings {
            clockStyle = ClockStyle.WORDS; clockFont = FontChoice.INSTRUMENT_SERIF; textFont = FontChoice.INSTRUMENT_SERIF
            wallpaperColor = 0xFF141F16.toInt(); wallpaperColor2 = 0xFF3F5E44.toInt()
        }
        shot("02_home_words_serif") { HomeScreenHost(s, true) }
    }

    @Test fun home_analog_paper() {
        val s = settings {
            clockStyle = ClockStyle.ANALOG
            wallpaperColor = 0xFFF3EEE5.toInt(); wallpaperColor2 = 0xFFE2D8C7.toInt(); dim = 0f
            textColor = Color(0xFF151514).toArgb(); textFont = FontChoice.FRAUNCES
        }
        shot("03_home_analog_paper") { HomeScreenHost(s, true) }
    }

    @Test fun home_stacked_two_columns() {
        val s = settings {
            clockStyle = ClockStyle.STACKED; clockFont = FontChoice.BEBAS_NEUE; homeColumns = 2; appTextScale = 1.2f
            essentials = apps.filter { !it.kind.isDistracting }.map { it.key }
            wallpaperColor = 0xFF1E1529.toInt(); wallpaperColor2 = 0xFF5E4570.toInt()
        }
        shot("04_home_stacked_two_columns") { HomeScreenHost(s, true) }
    }

    @Test fun home_first_run_not_default() {
        val s = settings { onboardingSeen = false; clockFont = FontChoice.CAVEAT; textFont = FontChoice.CAVEAT; homeNote = "Trust the process" }
        shot("05_home_not_default") { HomeScreenHost(s, false) }
    }

    @Test fun wall_empty() {
        val s = settings()
        shot("07_wall_empty") { WallScreen(s, apps, onOpen = {}, onBack = {}) }
    }

    @Test fun wall_search() {
        val s = settings { dailyOpenLimit = 1; gateSeconds = 0 }
        s.recordOpen("com.flipkart.android")
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { WallScreen(s, apps, onOpen = {}, onBack = {}) }
            }
        }
        compose.onNode(hasSetTextAction()).performTextInput("a")
        compose.mainClock.advanceTimeBy(1_200)
        compose.onRoot().captureRoboImage("build/screens/08_wall_search.png")
    }

    @Test fun pause() {
        val s = settings { pauseSeconds = 15; dailyOpenLimit = 5 }
        s.recordOpen("com.instagram.android"); s.recordOpen("com.instagram.android")
        val app = apps.first { it.label == "Instagram" }
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { PauseScreen(app, s, onProceed = { _, _ -> }, onCancel = {}) }
            }
        }
        compose.onNodeWithText("Reply to someone").performScrollTo()
        compose.mainClock.advanceTimeBy(1_200)
        compose.onRoot().captureRoboImage("build/screens/09_pause.png")
    }

    @Test fun pause_browser_intention() {
        val s = settings { pauseSeconds = 5 }
        val app = apps.first { it.label == "Chrome" }
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { PauseScreen(app, s, onProceed = { _, _ -> }, onCancel = {}) }
            }
        }
        compose.onNodeWithText("Look something up").performScrollTo().performClick()
        compose.mainClock.advanceTimeByFrame()
        compose.onNode(hasSetTextAction()).performScrollTo().performTextInput("train times to Pune")
        compose.mainClock.advanceTimeBy(6_000)
        compose.onRoot().captureRoboImage("build/screens/09b_pause_browser.png")
    }

    @Test fun pause_night() {
        // Night hours covering the whole day, so the capture doesn't depend on the CI clock.
        val s = settings { nightHours = true; nightStart = 0; nightEnd = 24; dailyOpenLimit = 6 }
        repeat(3) { s.recordOpen("com.google.android.youtube") }
        val app = apps.first { it.label == "YouTube" }
        shot("09c_pause_night") { PauseScreen(app, s, onProceed = { _, _ -> }, onCancel = {}) }
    }

    @Test fun pause_limit_reached() {
        val s = settings { dailyOpenLimit = 3 }
        repeat(3) { s.recordOpen("in.amazon.mShop.android.shopping") }
        val app = apps.first { it.label == "Amazon Shopping" }
        shot("10_pause_limit") { PauseScreen(app, s, onProceed = { _, _ -> }, onCancel = {}) }
    }

    @Test fun settings_top() {
        val s = settings()
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { SettingsScreen(s, apps, isDefault = false, onMakeDefault = {}, onBack = {}) }
            }
        }
        compose.waitForIdle()
        compose.onRoot().captureRoboImage("build/screens/11_settings_top.png")
    }

    // Settings has no infinite animations: render it on a very tall screen instead of scrolling.
    @Config(qualifiers = "w411dp-h3000dp-xxhdpi")
    @Test fun settings_full() {
        val s = settings { clockFont = FontChoice.FRAUNCES; clockWeight = 300 }
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { SettingsScreen(s, apps, isDefault = true, onMakeDefault = {}, onBack = {}) }
            }
        }
        compose.waitForIdle()
        compose.onRoot().captureRoboImage("build/screens/12_settings_full.png")
    }

    @Config(qualifiers = "w411dp-h3000dp-xxhdpi")
    @Test fun settings_strict_locked() {
        val s = settings { strictMode = true; dailyOpenLimit = 5 }
        compose.setContent {
            CompositionLocalProvider(LocalFixedNow provides now) {
                FocusTheme { SettingsScreen(s, apps, isDefault = true, onMakeDefault = {}, onBack = {}) }
            }
        }
        compose.waitForIdle()
        compose.onRoot().captureRoboImage("build/screens/13_settings_strict.png")
    }
}
