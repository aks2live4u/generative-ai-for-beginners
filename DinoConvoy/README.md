# Dino Convoy

A one-thumb arcade shooter for Android. You are in the back of a truck, the dinosaurs are behind you, and every ring you tap before it closes slows them down. Everything is captured, never killed.

- **Stage 1, Jungle River:** raptors, pteranodons and a charging Triceratops
- **Stage 2, Ruined Station:** night, rain and a T. rex that speeds up as it weakens

The game works offline. Its only permission is vibration. Models, textures, music and sound effects are all generated in code, so there are no asset files.

## Controls

Tap a ring to shoot, or hold and drag to keep firing. The number is how many hits it needs. Gold rings are bonus damage and green rings repair the truck.

## Build

```bash
cd web && npm install && npm run build && npm test   # bundle the game, then let bots play it
cd .. && ANDROID_HOME=/path/to/sdk ./build-apk.sh    # writes build/dino-convoy.apk
```

`npm test` needs Playwright. `build-apk.sh` needs SDK platform 35 and build-tools 35.0.0. Gradle files are included for Android Studio, but that route has not been tested yet.

The APK is signed with `~/.android/debug.keystore`, or the file named by `KEYSTORE`. Android only installs an update over an existing copy if both were signed with the same key.

## Layout

| Path | What it holds |
|------|---------------|
| `web/src/game.js` | Rules, enemies and the two stage scripts |
| `web/src/models.js` | Dinosaurs and vehicles |
| `web/src/world.js` | Scenery, weather and the curved road |
| `web/src/audio.js` | Synthesised music and sound |
| `web/index.html` | Menus and heads-up display |
| `app/` | Android shell |
