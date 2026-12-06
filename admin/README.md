# GETI Admin Android wrapper

This Android project opens the existing secure GETI Admin web application at:
https://getienglish.com/admin/

It does not copy or modify Supabase data or the exam/certificate backend. It is a WebView container for the hosted admin site.

## Build APK
1. Open this folder in Android Studio (recent version).
2. Allow Gradle sync and install Android SDK Platform 35 if prompted.
3. Select Build > Build Bundle(s) / APK(s) > Build APK(s).
4. APK output: `app/build/outputs/apk/debug/app-debug.apk`.

A GitHub Actions workflow is included at `.github/workflows/build-apk.yml`; push this project to a GitHub repository and run Actions > Build GETI Admin APK to obtain the debug APK artifact.

For public distribution, configure a private signing key and build a signed release APK. Do not distribute a debug APK as a production release.
