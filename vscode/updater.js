// Update check.
//
// The extension is not on the Marketplace, so nothing updates it silently.
// This asks GitHub for the newest release once a day, and if it is newer than
// what is installed, offers to open the release page. It sends nothing about
// the user: no id, no usage, only a plain GET for a public release list.

const https = require('https');

const REPO = 'Kiran-mondal/OmLang';
const STATE_KEY = 'omlang.lastUpdateCheck';
const ONE_DAY = 24 * 60 * 60 * 1000;

const parse = (version) => String(version).replace(/^v/, '').split('.').map(Number);

/** Is `candidate` newer than `current`? */
function isNewer(candidate, current) {
  const a = parse(candidate);
  const b = parse(current);
  for (let i = 0; i < 3; i += 1) {
    const left = a[i] || 0;
    const right = b[i] || 0;
    if (left > right) return true;
    if (left < right) return false;
  }
  return false;
}

function latestRelease() {
  return new Promise((resolve) => {
    const request = https.get(
      `https://api.github.com/repos/${REPO}/releases/latest`,
      { headers: { 'User-Agent': 'OmLang-VSCode', Accept: 'application/vnd.github+json' }, timeout: 8000 },
      (response) => {
        if (response.statusCode !== 200) {
          response.resume();
          resolve(null);
          return;
        }
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => { body += chunk; });
        response.on('end', () => {
          try {
            const data = JSON.parse(body);
            resolve({ tag: data.tag_name, url: data.html_url });
          } catch (error) {
            resolve(null);
          }
        });
      },
    );
    request.on('error', () => resolve(null));
    request.on('timeout', () => { request.destroy(); resolve(null); });
  });
}

/**
 * Check once a day, and only when the user has left the setting on.
 * A failure is silent: an update check must never interrupt work.
 */
function checkForUpdate(context, vscode) {
  const config = vscode.workspace.getConfiguration('omlang');
  if (config.get('checkForUpdates', true) === false) return;

  const last = context.globalState.get(STATE_KEY, 0);
  if (Date.now() - last < ONE_DAY) return;
  context.globalState.update(STATE_KEY, Date.now());

  const installed = context.extension.packageJSON.version;
  latestRelease().then((release) => {
    if (!release || !release.tag || !isNewer(release.tag, installed)) return;
    vscode.window
      .showInformationMessage(
        `OmLang ${release.tag.replace(/^v/, '')} is available. You have ${installed}.`,
        'Open the release',
        'Not now',
      )
      .then((choice) => {
        if (choice === 'Open the release') {
          vscode.env.openExternal(vscode.Uri.parse(release.url));
        }
      });
  });
}

module.exports = { checkForUpdate, isNewer };
