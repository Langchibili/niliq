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
      subproject.layout.buildDirectory.set(subproject.rootProject.file('../.b/' + outputPaths[0]))
      androidExtension.externalNativeBuild.cmake.buildStagingDirectory =
        subproject.rootProject.file('../.b/' + outputPaths[1])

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
          `android {\n${appMarker}\n    externalNativeBuild {\n        cmake {\n            buildStagingDirectory rootProject.file('../.b/a')\n        }\n    }`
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
        def shortCodegen = rootProject.file('../.b/rg/generated/source/codegen/jni').canonicalPath.replace('\\\\', '/')
        def replacement = "set(CODEGEN_JNI_DIR \${shortCodegen})"
        def cmakeContents = reanimatedCmakeLists.getText('UTF-8')
        if (cmakeContents.contains(expected)) {
          reanimatedCmakeLists.write(cmakeContents.replace(expected, replacement), 'UTF-8')
        }
      }
    }
  }
}
`;
    }

    return modConfig;
  });
};
