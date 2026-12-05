const { withAppBuildGradle } = require('expo/config-plugins');

const unsignedRelease = `
// Use an unsigned APK for internal checks or separate signing with apksigner.
if (providers.gradleProperty('venkyAndroidUnsignedRelease').isPresent()) {
    android.buildTypes.release.signingConfig = null
}
`;

module.exports = config => withAppBuildGradle(config, config => {
  const gradle = config.modResults;
  if (gradle.language !== 'groovy') {
    throw new Error('Unsigned Android release builds require the Expo Groovy template.');
  }
  if (!gradle.contents.includes(unsignedRelease)) gradle.contents += unsignedRelease;
  return config;
});
