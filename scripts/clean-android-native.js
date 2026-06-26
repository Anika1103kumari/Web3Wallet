/**
 * Clears stale CMake/prefab caches for Reanimated + Worklets native builds.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TARGETS = [
  'node_modules/react-native-reanimated/android/.cxx',
  'node_modules/react-native-reanimated/android/build/intermediates/cxx',
  'node_modules/react-native-worklets/android/.cxx',
  'node_modules/react-native-worklets/android/build/intermediates/cxx',
];

for (const rel of TARGETS) {
  const dir = path.join(ROOT, rel);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`[clean-android-native] Removed ${rel}`);
  }
}
