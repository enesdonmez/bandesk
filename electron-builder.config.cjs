require('dotenv/config');
const path = require('node:path');
const fs = require('node:fs');
const localElectron = path.join(__dirname, 'node_modules/electron/dist');
module.exports = {
  ...require('./package.json').build,
  directories: { ...require('./package.json').build.directories, output: `release/v${require('./package.json').version}` },
  electronDist: fs.existsSync(path.join(localElectron, 'electron.exe')) ? localElectron : undefined,
  publish: process.env.PANO_UPDATE_URL ? [{ provider: 'generic', url: process.env.PANO_UPDATE_URL }] : null,
};
