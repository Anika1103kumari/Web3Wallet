const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */

const projectRoot = __dirname;
const srcRoot = path.resolve(projectRoot, 'src');

// Do not alias @env here — react-native-dotenv in babel.config.js inlines .env values.
const aliases = {
  '@app': path.resolve(srcRoot, 'app'),
  '@features': path.resolve(srcRoot, 'features'),
  '@shared': path.resolve(srcRoot, 'shared'),
  '@crypto': path.resolve(srcRoot, 'crypto'),
  '@services': path.resolve(srcRoot, 'services'),
  '@config': path.resolve(srcRoot, 'config'),
};

const defaultConfig = getDefaultConfig(projectRoot);

const config = {
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      // @noble/hashes 1.x exports "./crypto" but internal code imports "./crypto.js".
      // Rewrite so Metro finds the correct exports entry and suppresses the warning.
      if (moduleName.endsWith('@noble/hashes/crypto.js')) {
        return context.resolveRequest(
          context,
          moduleName.replace('/crypto.js', '/crypto'),
          platform,
        );
      }

      for (const [alias, aliasPath] of Object.entries(aliases)) {
        if (moduleName === alias || moduleName.startsWith(`${alias}/`)) {
          const filePath = moduleName.replace(alias, aliasPath);
          return context.resolveRequest(context, filePath, platform);
        }
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);
