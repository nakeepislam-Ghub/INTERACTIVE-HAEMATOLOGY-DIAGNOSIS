#!/usr/bin/env bash
# Builds and signs download/interactive-haematology.apk without Gradle.
# Needs: a JDK, Android build-tools and an android.jar. The signing key stays OUTSIDE the repository.
#   BUILD_TOOLS=/path/build-tools/35.0.1 ANDROID_JAR=/path/platforms/android-35/android.jar \
#   KEYSTORE=/safe/place/haem-release.p12 KEYSTORE_PASS_FILE=/safe/place/password.txt ./android/build.sh
set -euo pipefail
: "${BUILD_TOOLS:?}" "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS_FILE:?}"
here=$(cd "$(dirname "$0")" && pwd); out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
apk="$here/../download/interactive-haematology.apk"
"$BUILD_TOOLS/aapt2" compile --dir "$here/res" -o "$out/res.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" -o "$out/base.apk" "$out/res.zip"
javac -encoding utf-8 --release 11 -classpath "$ANDROID_JAR" -d "$out/classes" $(find "$here/src" -name '*.java')
"$BUILD_TOOLS/d8" --release --min-api 24 --lib "$ANDROID_JAR" --output "$out" $(find "$out/classes" -name '*.class')
(cd "$out" && zip -q base.apk classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$out/base.apk" "$out/aligned.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias haem --ks-pass "file:$KEYSTORE_PASS_FILE" --v4-signing-enabled false --out "$apk" "$out/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --print-certs "$apk"
