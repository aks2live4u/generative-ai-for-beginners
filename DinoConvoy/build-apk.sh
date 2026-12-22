#!/usr/bin/env bash
# Builds dino-convoy.apk straight from the Android SDK tools (no Gradle, no downloads).
# Needs: ANDROID_HOME with platforms;android-35 and build-tools;35.0.0, plus a JDK 11+.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?set ANDROID_HOME to your Android SDK}"
BT="$ANDROID_HOME/build-tools/35.0.0"; JAR="$ANDROID_HOME/platforms/android-35/android.jar"
KEY="${KEYSTORE:-$HOME/.android/debug.keystore}"; OUT=build/apk; SRC=app/src/main
rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/gen" "$(dirname "$KEY")"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass android -keypass android -alias androiddebugkey \
  -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Android Debug,O=Android,C=US"
sed 's/<manifest /<manifest package="com.dinoconvoy" /' "$SRC/AndroidManifest.xml" > "$OUT/AndroidManifest.xml"
"$BT/aapt2" compile --dir "$SRC/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest "$OUT/AndroidManifest.xml" -A "$SRC/assets" --java "$OUT/gen" \
  --min-sdk-version 24 --target-sdk-version 35 --version-code 1 --version-name 1.0 --auto-add-overlay "$OUT/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$OUT/classes" $(find "$SRC/java" "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KEY" --ks-pass pass:android --key-pass pass:android --out build/dino-convoy.apk "$OUT/aligned.apk"
echo "Built $(pwd)/build/dino-convoy.apk"
