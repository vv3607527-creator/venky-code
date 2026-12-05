const { withAppBuildGradle } = require('expo/config-plugins');

const noticeAssets = `
android {
    sourceSets {
        main {
            assets.srcDir rootProject.file('../notices/android')
        }
    }
}
`;

module.exports = config => withAppBuildGradle(config, config => {
  const gradle = config.modResults;
  if (gradle.language !== 'groovy') {
    throw new Error('Android notice assets require the Expo Groovy template.');
  }
  if (!gradle.contents.includes(noticeAssets)) gradle.contents += noticeAssets;
  return config;
});
