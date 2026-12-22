// Update check, and the install that follows it.
//
// The extension is not on the Marketplace, so nothing updates it for you. This
// asks GitHub once a day for the newest release; when it is newer than the
// installed one it downloads the new .vsix and installs it, so nobody has to
// find the file and run a command by hand.
//
// It sends nothing about the user: one GET for a public release list, and one
// download of a public file.

const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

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

function get(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) {
      reject(new Error('too many redirects'));
      return;
    }
    const request = https.get(
      url,
      { headers: { 'User-Agent': 'OmLang-VSCode', Accept: 'application/vnd.github+json' }, timeout: 15000 },
      (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          response.resume();
          resolve(get(response.headers.location, redirects + 1));
          return;
        }
        if (response.statusCode !== 200) {
          response.resume();
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }
        resolve(response);
      },
    );
    request.on('error', reject);
    request.on('timeout', () => { request.destroy(new Error('timeout')); });
  });
}

function latestRelease() {
  return get(`https://api.github.com/repos/${REPO}/releases/latest`).then(
    (response) =>
      new Promise((resolve, reject) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => { body += chunk; });
        response.on('end', () => {
          try {
            const data = JSON.parse(body);
            const asset = (data.assets || []).find((item) => item.name === 'omlang.vsix');
            resolve({ tag: data.tag_name, url: data.html_url, asset: asset ? asset.browser_download_url : null });
          } catch (error) {
            reject(error);
          }
        });
      }),
  );
}

/** Save a URL to a temporary file and answer its path. */
function download(url) {
  return get(url).then(
    (response) =>
      new Promise((resolve, reject) => {
        const target = path.join(os.tmpdir(), `omlang-${Date.now()}.vsix`);
        const file = fs.createWriteStream(target);
        response.pipe(file);
        file.on('finish', () => file.close(() => resolve(target)));
        file.on('error', (error) => {
          fs.unlink(target, () => {});
          reject(error);
        });
      }),
  );
}

/**
 * Install a .vsix with the editor's own command line.
 *
 * `code` is the CLI that ships with VS Code; Insiders and the common forks
 * have their own. The first one that exists wins, and if none does the caller
 * falls back to telling the user where the file is.
 */
function install(vsixPath) {
  const names = ['code', 'code-insiders', 'codium', 'cursor'];
  return new Promise((resolve, reject) => {
    const attempt = (index) => {
      if (index >= names.length) {
        reject(new Error('no editor command line found'));
        return;
      }
      execFile(names[index], ['--install-extension', vsixPath, '--force'], { timeout: 120000 }, (error) => {
        if (error) {
          attempt(index + 1);
          return;
        }
        resolve(names[index]);
      });
    };
    attempt(0);
  });
}

/**
 * Check once a day, and update when there is something newer.
 *
 * A failure at any step is quiet: an update must never interrupt work or stop
 * the extension from starting.
 */
function checkForUpdate(context, vscode) {
  const config = vscode.workspace.getConfiguration('omlang');
  if (config.get('autoUpdate', true) === false) return;

  const last = context.globalState.get(STATE_KEY, 0);
  if (Date.now() - last < ONE_DAY) return;
  context.globalState.update(STATE_KEY, Date.now());

  const installed = context.extension.packageJSON.version;
  latestRelease()
    .then((release) => {
      if (!release || !release.tag || !isNewer(release.tag, installed) || !release.asset) return null;
      const fresh = release.tag.replace(/^v/, '');
      return download(release.asset).then((file) =>
        install(file).then((command) => ({ fresh, file, command })));
    })
    .then((result) => {
      if (!result) return;
      // the old file is no longer needed
      fs.unlink(result.file, () => {});
      vscode.window
        .showInformationMessage(
          `OmLang ${result.fresh} is installed. Reload the window to use it.`,
          'Reload now',
          'Later',
        )
        .then((choice) => {
          if (choice === 'Reload now') {
            vscode.commands.executeCommand('workbench.action.reloadWindow');
          }
        });
    })
    .catch(() => {
      // no network, no editor command line, a bad reply: say nothing
    });
}

module.exports = { checkForUpdate, isNewer, latestRelease, download, install };
