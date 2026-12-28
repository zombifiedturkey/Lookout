@echo off
rem Installs (or updates) the Lookout TV app on both Shields.
rem Needs adb (Android platform-tools) on this PC, and "Network debugging" turned on in each Shield's Developer options.
setlocal
set APK_URL=https://github.com/zombifiedturkey/Lookout/releases/download/tv-latest/lookout-tv.apk
set PKG=au.zombified.lookout.tv
set SHIELDS=10.0.0.45 10.0.0.34
cd /d "%~dp0"

where adb >nul 2>nul
if errorlevel 1 (
  echo adb was not found. Install Android platform-tools and add it to PATH, or run this from its folder.
  pause
  exit /b 1
)

echo Downloading the latest Lookout TV build...
curl -L -f -o lookout-tv.apk "%APK_URL%"
if errorlevel 1 (
  echo Download failed. Has the "Build Android TV app" action finished on GitHub yet?
  pause
  exit /b 1
)

for %%S in (%SHIELDS%) do (
  echo.
  echo === Shield %%S ===
  adb connect %%S:5555
  adb -s %%S:5555 install -r lookout-tv.apk
  if errorlevel 1 (
    echo Update failed, trying a clean install ^(this clears the saved server address^)...
    adb -s %%S:5555 uninstall %PKG%
    adb -s %%S:5555 install lookout-tv.apk
  )
  adb -s %%S:5555 shell am start -n %PKG%/au.zombified.lookout.MainActivity
)

echo.
echo Done. On first launch type your Lookout address, then sign in with your Lookout password.
pause
