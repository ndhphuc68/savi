const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');
config.resolver.assetExts.push('wasm');

// expo-sqlite's web implementation needs SharedArrayBuffer, which browsers only
// expose in a cross-origin-isolated context. Without these dev-server headers
// the app crashes at startup on web with "SharedArrayBuffer is not defined".
// See: https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/ (Web Support)
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => (req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    return middleware(req, res, next);
  },
};

module.exports = withNativeWind(config, {
  input: './src/global.css',
  inlineRem: 16,
});
