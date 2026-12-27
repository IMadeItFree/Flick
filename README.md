# Flick

A free, offline camera-roll sorter for Android 11 and later. [Download the Flick beta APK](https://github.com/IMadeItFree/Flick/releases/download/v1.0.0-beta.1/Flick.apk). The project uses Android MediaStore and a bundled interface in Android System WebView. It has no ad SDK, account, subscription, analytics, or internet permission.

## First run

1. Install the APK on an Android test device with a current Android System WebView.
2. Make a handful of disposable copies, including two identical photos, a screenshot, and a video. Back up anything important. Open Flick and grant photo and video access. Choose just the copies if Android offers a selection.
3. Tap **Start sorting**. Tap a card to preview it. Swipe right to keep it or left to flag it. Tap the curved arrow to undo. Sorting and undoing only change Flick’s saved decisions.
4. Tap the flag count to review your picks. Tap a check to keep an item. Tap **Move to Trash** and cancel the Android prompt once. Confirm that your copies remain in the gallery. Then try approving one disposable copy and verify it appears in your gallery’s Trash. Check that you can restore it.
5. Reopen Flick and refresh the gallery. Verify your remaining decisions. **Preferences → Reset sorting progress** clears decisions on this device.

Android handles Trash. The app never issues a permanent delete. Each request includes up to 250 items. Trash can still occupy device storage. Retention and sync behavior depend on the device and gallery service. Moving an item can affect other synced copies.

## How it works

- **Camera roll and months** sort local media that Android exposes to the app. Revoking access or editing a file can clear its previous sorting decision.
- **Duplicates** groups eligible photos by file size and then hashes the full readable bytes with SHA-256. Recompressed, edited or visually similar images can differ. The duplicate picker asks you to leave at least one copy. Check flags from other screens separately.
- **Screenshots** uses common English file and folder names. **Large videos** includes videos of at least 50 MB. Preview support depends on installed codecs.
- **Blurry photos** uses a sharpness estimate on a thumbnail. Low detail or an intentionally soft image may be suggested. Each choice is yours.
- **Privacy**. Decisions and preferences use local WebView storage. Thumbnails are cached in memory. The HTTPS origin used in code is intercepted inside the app. Assets are bundled in the APK. Network loads are blocked. The demo gallery from the video is separate from the app.

## Build a signed APK

Use Linux, Bash, a JDK with javac and keytool (tested with JDK 21), OpenSSL, zip, Android SDK Platform 35 and Android SDK Build Tools 35.0.1. If the Android SDK command-line tools are installed, you can install the SDK packages as follows.

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.1" "platform-tools"
bash build.sh
```

Set ANDROID_HOME to your SDK location. Set BUILD_TOOLS if the build-tools folder has a different name. The script builds, aligns, signs and verifies Flick.apk. It needs no Gradle project, cloud service or API key. Once these tools are installed the build works offline.

The first build creates a local signing key and password in ~/.local/share/flick-dev unless you set FLICK_KEYS. Keep the directory private and back it up securely. The provided test APK has its own signature. Its private key is excluded. To switch to your own signing key, uninstall the test build first, which clears Flick’s saved decisions. Choose your own signing identity before any public release. Future upgrades require the matching key and an increased versionCode in AndroidManifest.xml.

## Tests

The browser tests exercise the app’s actual local files with an in-memory gallery and a stand-in for Android. They use synthetic cards and never change device files. With Python 3 and Playwright installed, run the following in this directory.

```sh
python -m playwright install chromium
python tests/lab.py
python tests/extra.py
python tests/matrix.py
```

CHROME can specify an existing Chromium executable. The scripts write preview screenshots into shots/. They cover gesture decisions, undo, missing previews, a duplicate set, cancellation and approval callbacks, limited access, video-preview handoff, a 16,000-item index and 250-item batching. The layout script captures three portrait sizes and one landscape size for visual review.

The Java test sources are independent of the release build. AndroidTest.java runs with JUnit 4.13.2 and Robolectric 4.14.1, API 33. It checks permissions, local WebView setup, file matching, the MediaStore request contents, rejection of unknown keys and both activity results with a test provider. It does not press real system buttons. FocusTest.java is a desktop comparison using a sharp, detailed input photo and a softened version of it.

```sh
mkdir -p build/test
javac -d build/test app/src/main/java/app/flick/gallery/Focus.java tests/FocusTest.java
java -cp build/test app.flick.gallery.FocusTest /path/to/sharp-photo.jpg
```

## Source map

- app/src/main/java/app/flick/gallery/MainActivity.java handles permissions, media queries, previews, duplicate scanning and Trash.
- app/src/main/java/app/flick/gallery/Focus.java evaluates thumbnail sharpness.
- app/src/main/assets contains the offline interface and DM Sans, distributed with its SIL Open Font License in OFL.txt.
- app/src/main/res contains the Android theme and app icon.
