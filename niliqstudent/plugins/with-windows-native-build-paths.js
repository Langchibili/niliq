const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

const marker = '// NILIQ student Windows native module path fixes';
const appMarker = '// NILIQ student Windows app CMake path fix';
const gradleConfiguration = `
${marker}
def shortNativeBuilds = [
  'react-native-worklets': ['swg', 'swc'],
  'react-native-reanimated': ['srg', 'src']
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
const appGradleConfiguration = `

${appMarker}
tasks.configureEach { task ->
  if (task.name.startsWith('configureCMake') && task.project == project) {
    task.doFirst {
      def reanimatedCmakeLists = file("\${projectRoot}/node_modules/react-native-reanimated/Common/NativeView/CMakeLists.txt")
      if (!reanimatedCmakeLists.isFile()) {
        throw new GradleException("Reanimated CMakeLists not found: \${reanimatedCmakeLists}")
      }

      def expected = 'set(CODEGEN_JNI_DIR \${ANDROID_DIR}/build/generated/source/codegen/jni)'
      def shortCodegen = rootProject.file('../../.b/srg/generated/source/codegen/jni').canonicalPath.replace('\\\\', '/')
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

      def gestureCmakeLists = file("\${projectRoot}/node_modules/react-native-gesture-handler/android/CMakeLists.txt")
      if (!gestureCmakeLists.isFile()) {
        throw new GradleException("Gesture Handler CMakeLists not found: \${gestureCmakeLists}")
      }

      def gestureMarker = 'set(CMAKE_OBJECT_PATH_MAX 250) # NILIQ Windows path limit'
      def oldGestureMarker = 'set(CMAKE_OBJECT_PATH_MAX 128) # NILIQ Windows path limit'
      def gestureContents = gestureCmakeLists.getText('UTF-8')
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
      def shortGestureSourceRoot = rootProject.file('../../.b/sghs').canonicalFile
      project.copy {
        from gestureSourceRoot
        into shortGestureSourceRoot
      }
      def shortGestureSource = shortGestureSourceRoot.canonicalPath.replace('\\\\', '/')
      def previousGestureSource = rootProject.file('../.b/ghs').canonicalPath.replace('\\\\', '/')
      def expectedGestureGlob = 'file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS ../shared/shadowNodes/*.cpp)'
      def replacementGestureGlob = "file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS \${shortGestureSource}/*.cpp)"
      def previousGestureGlob = "file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS \${previousGestureSource}/*.cpp)"
      def expectedGestureInclude = 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC ../shared/shadowNodes)'
      def replacementGestureInclude = "target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC \${shortGestureSource})"
      def previousGestureInclude = "target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC \${previousGestureSource})"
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

      def gestureJniCmakeLists = file("\${projectRoot}/node_modules/react-native-gesture-handler/android/src/main/jni/CMakeLists.txt")
      if (!gestureJniCmakeLists.isFile()) {
        throw new GradleException("Gesture Handler JNI CMakeLists not found: \${gestureJniCmakeLists}")
      }

      def gestureRuntimeSourceRoot = file("\${projectRoot}/node_modules/react-native-gesture-handler/shared/runtime")
      if (!gestureRuntimeSourceRoot.isDirectory()) {
        throw new GradleException("Gesture Handler runtime source directory not found: \${gestureRuntimeSourceRoot}")
      }
      def shortGestureRuntimeRoot = rootProject.file('../../.b/sghr').canonicalFile
      project.copy {
        from gestureRuntimeSourceRoot
        into shortGestureRuntimeRoot
      }
      def shortGestureRuntimeSource = shortGestureRuntimeRoot.canonicalPath.replace('\\\\', '/')
      def expectedRuntimeGlob = '"\${RNGH_DIR}/shared/runtime/*.cpp"'
      def replacementRuntimeGlob = "\\\"\${shortGestureRuntimeSource}/*.cpp\\\""
      def expectedRuntimeInclude = '"\${RNGH_DIR}/shared/runtime"'
      def replacementRuntimeInclude = "\\\"\${shortGestureRuntimeSource}\\\""
      def previousRuntimeGlob = '"\${shortGestureRuntimeSource}/*.cpp"'
      def previousRuntimeInclude = '"\${shortGestureRuntimeSource}"'
      def jniContents = gestureJniCmakeLists.getText('UTF-8')
      if (jniContents.contains(expectedRuntimeGlob)) {
        jniContents = jniContents.replace(expectedRuntimeGlob, replacementRuntimeGlob)
      } else if (jniContents.contains(previousRuntimeGlob)) {
        jniContents = jniContents.replace(previousRuntimeGlob, replacementRuntimeGlob)
      } else if (!jniContents.contains(replacementRuntimeGlob)) {
        throw new GradleException("Unexpected Gesture Handler runtime source glob in \${gestureJniCmakeLists}")
      }
      if (jniContents.contains(expectedRuntimeInclude)) {
        jniContents = jniContents.replace(expectedRuntimeInclude, replacementRuntimeInclude)
      } else if (jniContents.contains(previousRuntimeInclude)) {
        jniContents = jniContents.replace(previousRuntimeInclude, replacementRuntimeInclude)
      } else if (!jniContents.contains(replacementRuntimeInclude)) {
        throw new GradleException("Unexpected Gesture Handler runtime include directory in \${gestureJniCmakeLists}")
      }
      if (jniContents != gestureJniCmakeLists.getText('UTF-8')) {
        gestureJniCmakeLists.write(jniContents, 'UTF-8')
      }
    }
  }
}
`;

module.exports = function withWindowsNativeBuildPaths(config) {
  config = withProjectBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('The student native path fix requires a Groovy Android build.gradle.');
    }

    if (!modConfig.modResults.contents.includes(marker)) {
      modConfig.modResults.contents += `\n${gradleConfiguration}`;
    }

    return modConfig;
  });

  return withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('The student app CMake path fix requires a Groovy Android app/build.gradle.');
    }

    if (!modConfig.modResults.contents.includes(appMarker)) {
      if (
        !modConfig.modResults.contents.includes('android {') ||
        !modConfig.modResults.contents.includes('    defaultConfig {')
      ) {
        throw new Error('The student Android app build.gradle has an unexpected structure.');
      }

      modConfig.modResults.contents = modConfig.modResults.contents
        .replace(
          'android {',
          `android {\n    externalNativeBuild {\n        cmake {\n                                buildStagingDirectory rootProject.file('../../.b/sa')\n        }\n    }`
        )
        .replace(
          '    defaultConfig {',
          `    defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments '-DCMAKE_OBJECT_PATH_MAX=250'\n            }\n        }`
        );
    }

    if (!modConfig.modResults.contents.includes(appMarker)) {
      modConfig.modResults.contents += appGradleConfiguration;
    }

    return modConfig;
  });
};
