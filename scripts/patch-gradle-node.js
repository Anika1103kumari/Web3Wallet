/**
 * Reanimated/Worklets Gradle scripts call bare `node`, which Android Studio cannot find
 * without nvm on PATH. Patch them to use rootProject.ext.nodeExecutable from node_path.gradle.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const NODE_CMD =
  '(rootProject.ext.has("nodeExecutable") ? rootProject.ext.nodeExecutable : "node")';

const TARGETS = [
  'node_modules/react-native-reanimated/android/build.gradle',
  'node_modules/react-native-worklets/android/build.gradle',
];

for (const rel of TARGETS) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    continue;
  }

  const original = fs.readFileSync(file, 'utf8');
  if (original.includes('rootProject.ext.nodeExecutable')) {
    continue;
  }

  const patched = original.replaceAll('commandLine("node",', `commandLine(${NODE_CMD},`);
  if (patched === original) {
    continue;
  }

  fs.writeFileSync(file, patched, 'utf8');
  console.log(`[patch-gradle-node] Patched ${rel}`);
}
