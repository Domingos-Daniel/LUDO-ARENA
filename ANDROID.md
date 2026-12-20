# Android test build

This project packages the Vite game with Capacitor. Android Studio, Android SDK (API 26+), and JDK 21 are required.

Build a debug APK from the repository root on Windows PowerShell:

```powershell
npm install
npm run build
npx cap sync android
.\android\gradlew.bat -p android assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

To install it on a connected Android phone, enable USB debugging, connect the phone, then run:

```powershell
C:\platform-tools\adb.exe devices
C:\platform-tools\adb.exe install -r android\app\build\outputs\apk\debug\app-debug.apk
```

This is a debug build signed with Android's development key. It is for local testing, not Play Store distribution.
