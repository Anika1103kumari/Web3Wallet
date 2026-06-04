const major = Number.parseInt(process.versions.node.split('.')[0], 10);
const minor = Number.parseInt(process.versions.node.split('.')[1], 10);
const patch = Number.parseInt(process.versions.node.split('.')[2], 10);

const meetsEngines =
  major > 22 || (major === 22 && (minor > 11 || (minor === 11 && patch >= 0)));

if (!meetsEngines) {
  console.error(
    `\nNode ${process.versions.node} does not satisfy engines.node (>=22.11.0).\n\n` +
      'React Native 0.85 and Metro require Node 22.11+.\n\n' +
      'Fix:\n' +
      '  nvm install 22\n' +
      '  nvm use\n' +
      '  nvm alias default 22\n',
  );
  process.exit(1);
}
