# Windows Expo Android Build Troubleshooting

This guide records the diagnosis and fix sequence used to build and install the NILIQ admin Expo development client on Windows. It is a troubleshooting reference for the student app's STU-01 phone build, not authorization to start a build or a claim that the student app has the same failure.

## Read this when

The student app builder should read this **before the STU-01 physical Android build**, after confirming its gate and heavy-job reservation. Apply the path workaround only if the student build reproduces an Android SDK discovery problem or a CMake/Ninja error involving long Windows paths, such as `Filename longer than 260 characters` or `ninja: error: mkdir(...)` with an encoded `C_/Users/.../node_modules/...` source path. First compare the student app's Expo, React Native, CMake, and native-module versions and inspect the failing path. Do not copy the admin plugin or its directory names unchanged.

If the failure is unrelated, preserve the exact output and diagnose that failure separately. This guide does not authorize STU-01, release builds, or any other heavy job.

## What failed and how the fix evolved

The admin app's first Windows Android attempt had two independent problems: Gradle did not have Android SDK environment variables, and native CMake/Ninja then generated object paths that exceeded Windows path limits. Fixing one native module exposed the next long path, so the final solution addressed each layer instead of repeatedly changing the drive alias.

| Failure point | Evidence and diagnosis | Fix that moved the build forward |
|---|---|---|
| Android SDK discovery | The build shell did not have `ANDROID_HOME` / `ANDROID_SDK_ROOT` set. | Set both variables to the installed SDK path in the same shell that runs Expo/Gradle. If Gradle still cannot locate it, set `sdk.dir` in the generated app's `android/local.properties` for that machine; do not commit a developer-specific SDK path. |
| Worklets CMake/Ninja | Ninja tried to create an object directory containing `C_/Users/langson/Desktop/Projects/niliq/niliqadmin/node_modules/react-native-worklets/...` and failed with `No such file or directory`. A `subst` drive alias still produced the canonical `C:/Users/...` source path. | Redirect the Worklets Gradle build directory and CMake staging directory to short paths outside `node_modules`; set `-DCMAKE_OBJECT_PATH_MAX=250`. |
| Reanimated CMake/Ninja | After Worklets completed, the same encoded absolute-source pattern failed under `react-native-reanimated`. | Add separate short Gradle and CMake output directories for Reanimated and the same bounded object-path argument. |
| Gesture Handler CMake/Ninja | After Worklets and Reanimated completed, Gesture Handler failed on its own long native path. | Add its own short output and staging directories. Fixing module outputs alone was not sufficient for later app-level codegen. |
| App-level Reanimated codegen | The app's CMake build reached Reanimated-generated `ComponentDescriptors.cpp.o` and reported `Filename longer than 260 characters` under `android/build/generated/source/codegen/jni`. | Redirect app CMake staging to a short path, set the app CMake object-path limit, and point Reanimated's generated JNI code at a short path before CMake configures. |
| App-level Gesture Handler codegen | Gesture Handler's generated source under `shared/shadowNodes` still made the app-level Ninja object path reach the Windows limit. Staging that source under `niliqadmin/.b/ghs` was still too long. | Stage the source under the shorter repository-root `.b/ghs`, then update the generated Gesture Handler CMake source glob and include directory to use that staged source. Keep its CMake object-path limit at 250. |

The repeated failures were useful signals: each named the next path layer that still needed shortening. A short *output* directory does not guarantee a short object path if CMake still encodes a long absolute *source* path in the object name.

The initial Worklets object path was 267 characters. Staging Gesture Handler under the app-local `.b/ghs` still left a 260-character path, at the Windows boundary; moving the staging directory to repository-root `.b/ghs` removed roughly 20 characters and left margin.

For another app, start with the module and path named by its first failure. If Worklets is the first failing subproject, redirect Worklets first; add Reanimated, Gesture Handler, or app-level codegen changes only if a later build log shows those paths failing too. Do not copy the full admin mapping pre-emptively.

## Working approach

### 1. Keep one canonical project path and resolve SDK discovery

Run Node, Expo, prebuild, Gradle, and codegen from the same real project directory. Do not build through `subst` or another drive alias: the failing Ninja object path resolved back to the canonical `C:/Users/...` source path.

In PowerShell, use the machine's actual Android SDK directory (the admin workstation used `C:\Users\langson\AppData\Local\Android\Sdk`):

```powershell
$env:ANDROID_HOME = '<installed Android SDK path>'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
```

Keep these variables set in the process that runs the build. If Gradle still reports that it cannot find the SDK, ensure `android/local.properties` contains `sdk.dir=<installed Android SDK path>` after Expo prebuild; keep this machine-specific file out of source control. Re-check the actual SDK path rather than copying the admin workstation's path.

### 2. Use an Expo config plugin for durable native changes

`npx expo prebuild` regenerates the native `android` directory. Therefore, edits made only to generated `android/build.gradle`, `android/app/build.gradle`, or files in `node_modules` are not durable. Put required Gradle/CMake modifications in a local Expo config plugin referenced from the app config. Regenerate with `npx expo prebuild --no-install`, then inspect the generated Gradle settings before starting the expensive build.

The admin plugin is an implementation reference: [with-windows-native-build-paths.js](../niliqadmin/plugins/with-windows-native-build-paths.js). Its directory paths and CMake string matches are specific to the admin app and its dependency versions. The plugin checks expected source snippets and throws when they differ; preserve that fail-fast behavior when adapting it. Do not patch `node_modules` manually and assume the change will survive dependency installation.

The final admin layout used unique root-level paths:

| Native target | Gradle build directory | CMake staging directory | Additional path reduction |
|---|---|---|---|
| Worklets | `.b/wg` | `.b/wc` | `-DCMAKE_OBJECT_PATH_MAX=250` |
| Reanimated | `.b/rg` | `.b/rc` | Generated JNI codegen under `.b/rg/generated/source/codegen/jni` |
| Gesture Handler | `.b/gg` | `.b/gc` | `shared/shadowNodes` staged under `.b/ghs`; CMake glob and include point to the staged source; object-path limit 250 |
| App CMake/codegen | N/A | `.b/a` | App CMake object-path limit 250 |

These are relative to the repository root in the admin project. Root-level `.b` is ignored by the repository. For the student app, calculate and verify its own paths from its generated Android project; do not paste these values blindly. `CMAKE_OBJECT_PATH_MAX=250` helped keep generated object paths below the Windows limit, but it did not replace shortening the source or codegen paths that were still too long.

### 3. Validate the plugin and generated native project before building

From the correct app directory:

```powershell
# Replace this with the actual student-local plugin filename before running.
$pluginFile = '.\plugins\<student-local-plugin-file>.js'
node --check $pluginFile
npx expo config --type prebuild
npx expo prebuild --no-install
```

Check each command's exit code. Inspect the generated `android/build.gradle` and `android/app/build.gradle` for the intended build/staging directories and CMake arguments. If codegen source paths are part of the error, inspect the generated or dependency CMakeLists used by that task too. Stop and adapt the plugin if the dependency's source text or project layout differs; do not proceed on the assumption that a config resolution or prebuild success proves the native build will work.

The admin used a serialized Gradle configuration in its build shell to limit resource use:

```powershell
$env:GRADLE_OPTS = '-Dorg.gradle.jvmargs=-Xmx2048m -Dorg.gradle.parallel=false -Dorg.gradle.workers.max=1'
```

Tune this only for the available machine; keep heavy native builds serialized and follow the current `docs/heavy-jobs.md` reservation process.

### 4. Build first; install and capture evidence only after an APK exists

Check ADB before building and identify the intended physical phone. Set the three variables below to the student's actual device, app ID, and supported target ABI; the admin device used `arm64-v8a`.

```powershell
$deviceSerial = '<serial from adb devices>'
$applicationId = '<application ID from app config/Gradle>'
$androidArchitectures = 'arm64-v8a'
adb devices -l
adb -s $deviceSerial shell getprop ro.product.model
adb -s $deviceSerial shell getprop ro.build.version.release
adb -s $deviceSerial shell getprop ro.product.cpu.abilist
```

Build the debug APK **without installing it**. From the app root, set `$deviceSerial` to the phone serial reported by ADB, then run:

```powershell
Push-Location .\android
.\gradlew.bat app:assembleDebug -x lint -x test --configure-on-demand --build-cache -PreactNativeDevServerPort=8081 "-PreactNativeArchitectures=$androidArchitectures"
$buildExitCode = $LASTEXITCODE
Pop-Location
if ($buildExitCode -ne 0) { throw "Gradle assembleDebug failed with exit code $buildExitCode" }
```

The admin build completed Gradle in 35m 46s. Do not treat a long initial build as success or immediate failure; wait for its actual exit code and `BUILD SUCCESSFUL` output. Keep the reserved heavy-job row open while the build or an owned server is active.

Verify that the expected APK exists before attempting install, launch, or screenshot:

```powershell
$apk = '.\android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw "Expected APK was not produced: $apk" }
Get-Item $apk | Select-Object FullName, Length, LastWriteTime
```

Only after the build succeeds and the APK exists, install it and verify the installed package name from the generated app config/Gradle file:

```powershell
adb -s $deviceSerial install -r $apk
adb -s $deviceSerial shell pm path $applicationId
```

For strict APK-before-install validation, do not use `npx expo run:android` as the build-only step: Expo CLI also installs/opens the app after Gradle. Start the project's dev-client Metro server separately after the APK is installed:

```powershell
npx expo start --dev-client
```

Open the printed development URL using the installed dev client. For Wi-Fi, the phone and host must be able to reach each other on the selected LAN address. For USB-only connectivity, check `adb reverse --list`; if required, configure `adb -s $deviceSerial reverse tcp:8081 tcp:8081` and make sure the dev-client URL uses the corresponding loopback host. Confirm the phone can reach Metro; USB debugging alone does not guarantee access to the host URL.

The admin's first Metro bundle took 341441 ms and bundled 1778 modules. Do not treat an in-progress `Bundling`/`Reloading` screen as success or failure; wait for `Android Bundled` and the rendered app. A phone may sleep during the bundle; wake it normally and capture only after the app screen is visible. Do not bypass a device credential prompt.

Capture a real-device screenshot only after visual confirmation. Example:

```powershell
$remoteScreenshot = '/sdcard/student-first-screen.png'
$evidenceScreenshot = '.\docs\evidence\G3\student-first-screen.png'
adb -s $deviceSerial shell screencap -p $remoteScreenshot
adb -s $deviceSerial pull $remoteScreenshot $evidenceScreenshot
```

Open and inspect the pulled image. A loading screen, lock screen, black screen, or screenshot from an emulator is not first-screen evidence. Once verification is complete, stop only the task-owned Metro/build process, confirm its port is free, and close that task's heavy-job row. Do not stop unrelated processes.

## Admin evidence from the successful attempt

- [Final Gradle and Metro output](./evidence/G3/admin-run-android-short-root.log): `BUILD SUCCESSFUL in 35m 46s`; `Android Bundled 341441ms ... (1778 modules)`.
- [Install output](./evidence/G3/admin-install-short-root.log): streamed install reported `Success`.
- [Device record](./evidence/G3/admin-device.txt): Infinix X6819, Android 12, SDK 31.
- [First-screen screenshot](./evidence/G3/admin-front-screen.png): captured from the physical phone and visibly shows Lecturer and App admin.
- [Admin plugin](../niliqadmin/plugins/with-windows-native-build-paths.js): full implemented path adaptation.
- Earlier failure logs show the progression: `admin-run-android-shortpath.log`, `admin-run-android-pathfix.log`, `admin-run-android-standing.log`, `admin-run-android-reconnected.log`, `admin-run-android-gesture-objectpath.log`, and `admin-run-android-gesture-staged.log`.

The guide describes a successful app build/install and screen capture. The orchestrator owns `docs/status.md`; only its review can record G3 with the required reviewer response ID. This guide does not pass G3, G4, or any other gate by itself.
