const { withAppBuildGradle } = require('expo/config-plugins');

// Signs releases with credentials/keystore.properties when it exists; otherwise falls back to the debug key.
const SNIPPET = `
def gofitKeyFile = file("\${rootDir}/../credentials/keystore.properties")
def gofitKey = new Properties()
if (gofitKeyFile.exists()) { gofitKeyFile.withInputStream { gofitKey.load(it) } }
else { logger.warn("GoFit: credentials/keystore.properties is missing, so this build uses the public debug key. Do not publish it.") }
`;

module.exports = (config) => withAppBuildGradle(config, (c) => {
  let s = c.modResults.contents;
  if (s.includes('gofitKeyFile')) return c;
  s = s.replace(/\nandroid \{/, `${SNIPPET}\nandroid {`);
  s = s.replace(/signingConfigs \{/, `signingConfigs {
        if (gofitKeyFile.exists()) {
            release {
                storeFile file("\${rootDir}/../credentials/" + gofitKey['storeFile'])
                storePassword gofitKey['storePassword']
                keyAlias gofitKey['keyAlias']
                keyPassword gofitKey['keyPassword']
            }
        }`);
  const release = s.lastIndexOf('signingConfig signingConfigs.debug');
  if (release < 0) throw new Error('withReleaseSigning: release signingConfig not found');
  s = `${s.slice(0, release)}signingConfig gofitKeyFile.exists() ? signingConfigs.release : signingConfigs.debug${s.slice(release + 'signingConfig signingConfigs.debug'.length)}`;
  c.modResults.contents = s;
  return c;
});
