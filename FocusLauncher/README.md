# Focus Launcher

A calm Android home screen that helps you use your phone less: no unnecessary shopping, no
aimless browsing.

## What it does

- **Only essentials on the home screen.** Pin as many as you need (up to 30), in one or two
  columns, and the list scrolls if it gets long. Apps are shown as text with no icons or badges.
  On first run it picks Phone, Messages, Camera and Clock.
- **Clone apps included.** Dual or cloned apps (for example a second WhatsApp) and work-profile
  apps are listed and labelled the way your phone names them, such as "Dual WhatsApp" or
  "WhatsApp (2)".
- **Everything else is behind a wall.** Swipe up, or tap "everything else", to reach it. You first
  wait a few seconds on a "What do you need?" screen. By default the wall only searches, so you
  type the app you came for and there's no list to scroll through.
- **A pause before distracting apps.** Shopping (Amazon, Flipkart, Myntra, Meesho, Temu, Shein,
  and others), social, video and browser apps are detected automatically. Opening one shows a
  breathing countdown, asks why you're opening it, and tells you how many times you've opened it
  today and how long you've used it. The big button takes you home, and the open button stays
  greyed out until the countdown ends and you pick a reason.
- **Positive feedback.** The home screen shows today's screen time and how many distractions
  you skipped.
- **Set as default in one tap.** Until Focus Launcher is your default home app, a "Make this
  your home screen" banner sits at the top of the home screen. Tapping it opens Android's
  "set default home app" dialog. If that isn't available, it opens the Home-app settings.
  Settings shows whether it's the default and lets you switch back at any time.
- **Reasons that fit the app.** Chrome asks what you're looking up, shopping apps ask what you need
  to buy, and chat apps ask who you're messaging. Your answer shows up in the reminder when your
  time is up.
- **Strict mode, daily limits and session reminders** keep the friction from being switched off in
  a weak moment.
- **Make it yours:**
  - Wallpaper: a photo from your gallery, a colour gradient, or your phone's own wallpaper,
    with a dim slider.
  - Clocks: Digital, Stacked, Words ("it's quarter past seven"), Analog or Minimal, with a
    size slider and a 12/24-hour switch.
  - Fonts: 8 built-in styles, or import any `.ttf`/`.otf` font file.
  - Text colour, and a "home note" line under the clock for an intention or reminder.
  - World clocks: up to 4 cities under your clock, showing the time difference and whether it's
    tomorrow or yesterday there.

## The night-sky redesign

- **The pause is a moon.** It waxes from new to full while you wait; the app opens once it's full.
  Today's opens appear as stars against your daily limit.
- **The wait grows.** Each later open of the same app today waits longer (x2, x3, x4, up to two
  minutes), and night hours (default 23:00 to 06:00) add half again, dim the home screen and remind
  you that sleep is the better app.
- **Name it.** From the third open of the day, every purposeful reason asks "what exactly?".
- **The wall waits while you type.** Results appear after a few seconds; backing out before that
  counts as a skipped distraction, and the home screen briefly says "Good call".
- **Frosted glass.** The world clocks, home notices and the bottom dock are panes of frosted glass:
  your wallpaper shows through them, blurred (Android 12 and newer; older phones get a frosted tint).
  The pause and the wall sit on your own wallpaper, heavily frosted.

## Gestures

| Action | Gesture |
| --- | --- |
| Open the wall | Swipe up, or tap "↑ everything else" |
| Settings | Long-press anywhere on the home screen, or tap "settings" |
| Pin an app or mark it distracting | Long-press it inside the wall |

## Install

1. On your phone, download the APK (about 8 MB):
   [FocusLauncher.apk](https://github.com/aks2live4u/generative-ai-for-beginners/releases/download/focus-launcher-latest/FocusLauncher.apk)
2. Open it and allow installs from your browser when Android asks.
3. Open Focus Launcher and tap the **Make this your home screen** banner, then choose
   Focus Launcher. You can also do this from Settings.
4. Optional: in Settings → Screen time, tap **Grant usage access** to see screen time.

To build it yourself, open this folder in Android Studio, or run `./gradlew assembleDebug`
with an Android SDK installed. Requires Android 8.0 or newer.

## Privacy

Everything stays on your phone. The app has no internet permission, no analytics and no
account.
