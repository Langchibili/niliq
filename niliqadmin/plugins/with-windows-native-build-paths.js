const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

const marker = '// NILIQ Windows native path fix';
const gradleConfiguration = `
${marker}
def shortNativeBuilds = [
  'react-native-worklets': ['wg', 'wc'],
  'react-native-reanimated': ['rg', 'rc'],
  'react-native-gesture-handler': ['gg', 'gc']
]

subprojects { subproject ->
  def outputPaths = shortNativeBuilds[subproject.name]
  if (outputPaths != null) {
    subproject.plugins.withId('com.android.library') {
      def androidExtension = subproject.extensions.getByName('android')
      subproject.layout.buildDirectory.set(subproject.rootProject.file('../../.b/' + outputPaths[0]))
      androidExtension.externalNativeBuild.cmake.buildStagingDirectory =
        subproject.rootProject.file('../../.b/' + outputPaths[1])

      def cmakeArguments = androidExtension.defaultConfig.externalNativeBuild.cmake.arguments
      def objectPathLimit = '-DCMAKE_OBJECT_PATH_MAX=250'
      if (!cmakeArguments.contains(objectPathLimit)) {
        cmakeArguments.add(objectPathLimit)
      }
    }
  }
}
`;

module.exports = function withWindowsNativeBuildPaths(config) {
  config = withProjectBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('The Windows native build path fix requires a Groovy Android build.gradle.');
    }

    if (!modConfig.modResults.contents.includes(marker)) {
      modConfig.modResults.contents += `\n${gradleConfiguration}`;
    }

    return modConfig;
  });

  return withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('The app CMake path fix requires a Groovy Android app/build.gradle.');
    }

    const appMarker = '// NILIQ: keep app CMake object paths within Windows path limits';
    if (!modConfig.modResults.contents.includes(appMarker)) {
      modConfig.modResults.contents = modConfig.modResults.contents
        .replace(
          'android {',
          `android {\n${appMarker}\n    externalNativeBuild {\n        cmake {\n                      buildStagingDirectory rootProject.file('../../.b/a')\n        }\n    }`
        )
        .replace(
          '    defaultConfig {',
          `    defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments '-DCMAKE_OBJECT_PATH_MAX=250'\n            }\n        }`
        );
    }

    if (!modConfig.modResults.contents.includes('// NILIQ: point Reanimated codegen at short path')) {
      modConfig.modResults.contents += `

// NILIQ: point Reanimated codegen at short path
tasks.configureEach { task ->
  if (task.name.startsWith('configureCMake') && task.project == project) {
    task.doFirst {
      def reanimatedCmakeLists = file("\${projectRoot}/node_modules/react-native-reanimated/Common/NativeView/CMakeLists.txt")
      if (reanimatedCmakeLists.isFile()) {
        def expected = 'set(CODEGEN_JNI_DIR \${ANDROID_DIR}/build/generated/source/codegen/jni)'
        def shortCodegen = rootProject.file('../../.b/rg/generated/source/codegen/jni').canonicalPath.replace('\\\\', '/')
        def previousCodegen = rootProject.file('../.b/rg/generated/source/codegen/jni').canonicalPath.replace('\\\\', '/')
        def replacement = "set(CODEGEN_JNI_DIR \${shortCodegen})"
        def previousReplacement = "set(CODEGEN_JNI_DIR \${previousCodegen})"
        def cmakeContents = reanimatedCmakeLists.getText('UTF-8')
        if (cmakeContents.contains(expected)) {
          reanimatedCmakeLists.write(cmakeContents.replace(expected, replacement), 'UTF-8')
        } else if (cmakeContents.contains(previousReplacement)) {
          reanimatedCmakeLists.write(cmakeContents.replace(previousReplacement, replacement), 'UTF-8')
        } else if (!cmakeContents.contains(replacement)) {
          throw new GradleException("Unexpected Reanimated CODEGEN_JNI_DIR in \${reanimatedCmakeLists}")
        }
      } else {
        throw new GradleException("Reanimated CMakeLists not found: \${reanimatedCmakeLists}")
      }

      def gestureCmakeLists = file("\${projectRoot}/node_modules/react-native-gesture-handler/android/CMakeLists.txt")
      if (!gestureCmakeLists.isFile()) {
        throw new GradleException("Gesture Handler CMakeLists not found: \${gestureCmakeLists}")
      }
      def gestureMarker = 'set(CMAKE_OBJECT_PATH_MAX 250) # NILIQ Windows path limit'
      def gestureContents = gestureCmakeLists.getText('UTF-8')
      def oldGestureMarker = 'set(CMAKE_OBJECT_PATH_MAX 128) # NILIQ Windows path limit'
      if (gestureContents.contains(oldGestureMarker)) {
        gestureContents = gestureContents.replace(oldGestureMarker, gestureMarker)
      } else if (!gestureContents.contains(gestureMarker)) {
        def gestureProject = 'project(GestureHandlerCodegen)'
        if (!gestureContents.contains(gestureProject)) {
          throw new GradleException("Unexpected Gesture Handler CMake project in \${gestureCmakeLists}")
        }
        gestureContents = gestureContents.replace(gestureProject, gestureProject + '\\n' + gestureMarker)
      }

      def gestureSourceRoot = file("\${projectRoot}/node_modules/react-native-gesture-handler/shared/shadowNodes")
      if (!gestureSourceRoot.isDirectory()) {
        throw new GradleException("Gesture Handler source directory not found: \${gestureSourceRoot}")
      }
      def shortGestureSourceRoot = rootProject.file('../../.b/ghs').canonicalFile
      def previousGestureSourceRoot = rootProject.file('../.b/ghs').canonicalFile
      project.copy {
        from gestureSourceRoot
        into shortGestureSourceRoot
      }
      def shortGestureSource = shortGestureSourceRoot.canonicalPath.replace('\\\\', '/')
      def expectedGestureGlob = 'file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS ../shared/shadowNodes/*.cpp)'
      def replacementGestureGlob = "file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS \${shortGestureSource}/*.cpp)"
      def previousGestureGlob = "file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS \${previousGestureSourceRoot.canonicalPath.replace('\\\\', '/')}/*.cpp)"
      def expectedGestureInclude = 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC ../shared/shadowNodes)'
      def replacementGestureInclude = "target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC \${shortGestureSource})"
      def previousGestureInclude = "target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC \${previousGestureSourceRoot.canonicalPath.replace('\\\\', '/')})"
      if (gestureContents.contains(expectedGestureGlob)) {
        gestureContents = gestureContents.replace(expectedGestureGlob, replacementGestureGlob)
      } else if (gestureContents.contains(previousGestureGlob)) {
        gestureContents = gestureContents.replace(previousGestureGlob, replacementGestureGlob)
      } else if (!gestureContents.contains(replacementGestureGlob)) {
        throw new GradleException("Unexpected Gesture Handler source glob in \${gestureCmakeLists}")
      }
      if (gestureContents.contains(expectedGestureInclude)) {
        gestureContents = gestureContents.replace(expectedGestureInclude, replacementGestureInclude)
      } else if (gestureContents.contains(previousGestureInclude)) {
        gestureContents = gestureContents.replace(previousGestureInclude, replacementGestureInclude)
      } else if (!gestureContents.contains(replacementGestureInclude)) {
        throw new GradleException("Unexpected Gesture Handler include directory in \${gestureCmakeLists}")
      }
      if (gestureContents != gestureCmakeLists.getText('UTF-8')) {
        gestureCmakeLists.write(gestureContents, 'UTF-8')
      }
    }
  }
}
`;
    }

    return modConfig;
  });
};
