# Android app (APK)

A small window (WebView) onto the published book. It holds no book content: the book's service
worker downloads and keeps the offline copy, so web updates reach the app without a new APK.

- Build: `./android/build.sh` (see the top of the script). Output: `download/interactive-haematology.apk`.
- Raise `android:versionCode` in `AndroidManifest.xml` for every new APK.
- **Never commit the signing key or its password.** Every update must be signed with the same key,
  or phones will refuse to install it over the old app.
- Not available inside the APK: printing, the FlowEdu report pop-up, and the phone's share sheet.
