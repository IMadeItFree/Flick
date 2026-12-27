#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Use Android SDK 35 with build-tools 35.0.1}"
bt="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.1}"
sdk="$ANDROID_HOME/platforms/android-35/android.jar"
src=app/src/main
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out/classes"
"$bt/aapt2" compile --dir "$src/res" -o "$out/res.zip"
"$bt/aapt2" link -I "$sdk" --manifest "$src/AndroidManifest.xml" -A "$src/assets" -o "$out/ui.apk" "$out/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$bt/core-lambda-stubs.jar:$sdk" -d "$out/classes" "$src/java/app/flick/gallery/"*.java
(cd "$out/classes" && zip -qr ../code.jar .)
"$bt/d8" --release --min-api 30 --lib "$sdk" --output "$out" "$out/code.jar"
(cd "$out" && zip -q ui.apk classes.dex)
"$bt/zipalign" -f -p 4 "$out/ui.apk" "$out/aligned.apk"
: "${FLICK_KEYS:=$HOME/.local/share/flick-dev}"
if [[ ! -f "$FLICK_KEYS/flick.p12" ]]; then
    umask 077
    mkdir -p "$FLICK_KEYS"
    openssl rand -base64 32 > "$FLICK_KEYS/pw"
    keytool -genkeypair -keystore "$FLICK_KEYS/flick.p12" -storepass:file "$FLICK_KEYS/pw" -keyalg RSA -keysize 3072 -validity 10000 -alias flick -dname 'CN=Flick Local Build'
fi
"$bt/apksigner" sign --ks "$FLICK_KEYS/flick.p12" --ks-pass "file:$FLICK_KEYS/pw" --out Flick.apk "$out/aligned.apk"
"$bt/apksigner" verify --verbose Flick.apk
