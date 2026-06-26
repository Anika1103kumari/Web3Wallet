/**
 * Resolves a Node.js binary that satisfies package.json engines.node (>=22.11.0).
 * Used by Gradle (android/node-binary.properties) and npm android:release scripts.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(ROOT, 'android');
const PROPERTIES_FILE = path.join(ANDROID_DIR, 'node-binary.properties');
const MIN_MAJOR = 22;
const MIN_MINOR = 11;

function parseVersion(version) {
  const cleaned = version.replace(/^v/, '');
  const [major, minor = '0', patch = '0'] = cleaned.split('.');
  return {
    major: Number.parseInt(major, 10) || 0,
    minor: Number.parseInt(minor, 10) || 0,
    patch: Number.parseInt(patch, 10) || 0,
  };
}

function meetsEngines(version) {
  const { major, minor, patch } = parseVersion(version);
  if (major > MIN_MAJOR) {
    return true;
  }
  if (major < MIN_MAJOR) {
    return false;
  }
  if (minor > MIN_MINOR) {
    return true;
  }
  if (minor < MIN_MINOR) {
    return false;
  }
  return patch >= 0;
}

function nodeVersionAt(binary) {
  try {
    const out = execFileSync(binary, ['-p', 'process.versions.node'], {
      encoding: 'utf8',
    }).trim();
    return out;
  } catch {
    return null;
  }
}

function isUsableNode(binary) {
  if (!binary || !fs.existsSync(binary)) {
    return false;
  }
  const version = nodeVersionAt(binary);
  return version != null && meetsEngines(version);
}

function readPropertiesNode() {
  if (!fs.existsSync(PROPERTIES_FILE)) {
    return null;
  }
  const line = fs
    .readFileSync(PROPERTIES_FILE, 'utf8')
    .split('\n')
    .find((l) => l.startsWith('nodeBinary='));
  if (!line) {
    return null;
  }
  return line.slice('nodeBinary='.length).trim().replace(/^["']|["']$/g, '');
}

function readXcodeEnvNode() {
  const envFile = path.join(ROOT, 'ios', '.xcode.env.local');
  if (!fs.existsSync(envFile)) {
    return null;
  }
  const line = fs
    .readFileSync(envFile, 'utf8')
    .split('\n')
    .find((l) => l.includes('NODE_BINARY'));
  if (!line || !line.includes('=')) {
    return null;
  }
  const value = line.slice(line.indexOf('=') + 1).trim();
  if (!value || value.includes('command -v')) {
    return null;
  }
  return value.replace(/^["']|["']$/g, '');
}

function listNvmNodes() {
  const nvmRoot = path.join(process.env.HOME || '', '.nvm', 'versions', 'node');
  if (!fs.existsSync(nvmRoot)) {
    return [];
  }

  return fs
    .readdirSync(nvmRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(nvmRoot, entry.name, 'bin', 'node'))
    .filter((binary) => fs.existsSync(binary));
}

function pickBestNode(candidates) {
  const ranked = candidates
    .map((binary) => ({ binary, version: nodeVersionAt(binary) }))
    .filter((item) => item.version && meetsEngines(item.version))
    .sort((a, b) => {
      const av = parseVersion(a.version);
      const bv = parseVersion(b.version);
      if (av.major !== bv.major) return bv.major - av.major;
      if (av.minor !== bv.minor) return bv.minor - av.minor;
      return bv.patch - av.patch;
    });

  return ranked[0]?.binary ?? null;
}

function resolveNodeBinary() {
  const fromEnv = process.env.NODE_BINARY;
  if (isUsableNode(fromEnv)) {
    return fromEnv;
  }

  const fromProps = readPropertiesNode();
  if (isUsableNode(fromProps)) {
    return fromProps;
  }

  const fromXcode = readXcodeEnvNode();
  if (isUsableNode(fromXcode)) {
    return fromXcode;
  }

  const homebrew = ['/opt/homebrew/bin/node', '/usr/local/bin/node'].filter((p) =>
    fs.existsSync(p),
  );
  const fromNvm = listNvmNodes();
  return pickBestNode([...fromNvm, ...homebrew, process.execPath]);
}

function writeProperties(binary) {
  fs.mkdirSync(ANDROID_DIR, { recursive: true });
  fs.writeFileSync(PROPERTIES_FILE, `nodeBinary=${binary}\n`, 'utf8');
}

function main() {
  const write = process.argv.includes('--write-properties');
  const binary = resolveNodeBinary();

  if (!binary) {
    console.error(
      '\nNo Node.js >=22.11.0 found for Android Gradle builds.\n\n' +
        'Fix:\n' +
        '  nvm install 22\n' +
        '  nvm use 22\n' +
        '  nvm alias default 22\n' +
        '  npm run postinstall\n',
    );
    process.exit(1);
  }

  if (write) {
    writeProperties(binary);
    console.log(`[resolve-node-binary] Wrote ${PROPERTIES_FILE}`);
  }

  process.stdout.write(binary);
}

main();
