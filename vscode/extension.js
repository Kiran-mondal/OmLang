const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

const { toSvg } = require('./scene-svg');

let channel = null;
let engine = null;

function getChannel() {
  if (!channel) {
    channel = vscode.window.createOutputChannel('OmLang');
  }
  return channel;
}

function settings() {
  const config = vscode.workspace.getConfiguration('omlang');
  return {
    runner: config.get('runner', 'bundled'),
    python: config.get('pythonPath', 'python3'),
    compiler: config.get('compilerPath', ''),
  };
}

/** The engine bundled into the extension; no Python, no install. */
function loadEngine() {
  if (!engine) engine = require('./engine.cjs');
  return engine;
}

function quote(value) {
  const escaped = String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

function activeOmFile() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'omlang') {
    vscode.window.showWarningMessage('Open an OmLang (.om) file first.');
    return null;
  }
  return editor.document;
}

function report(document, result) {
  const out = getChannel();
  out.clear();
  out.appendLine(`> om run ${path.basename(document.fileName)}`);
  out.appendLine('');
  if (result.result) out.appendLine(result.result);
  if (!result.success) out.appendLine(result.error);
  if (!result.result && result.success) out.appendLine('(no output)');
  out.show(true);
}

/** Fallback: shell out to the Python compiler when the bundle is not usable. */
function runWithPython(document) {
  const { python, compiler } = settings();
  const run = `${python} -m omlang run ${quote(document.fileName)}`;
  const terminal =
    vscode.window.terminals.find((t) => t.name === 'OmLang') ||
    vscode.window.createTerminal('OmLang');
  terminal.show();
  terminal.sendText(compiler ? `cd ${quote(compiler)} && ${run}` : run);
}

function runFile() {
  const document = activeOmFile();
  if (!document) return;

  if (settings().runner === 'python') {
    runWithPython(document);
    return;
  }

  try {
    const { runOmLang } = loadEngine();
    report(document, runOmLang(document.getText()));
  } catch (error) {
    getChannel().appendLine(
      `Could not run in the extension (${error.message}). Falling back to the Python compiler.`,
    );
    runWithPython(document);
  }
}

async function renderFile() {
  const document = activeOmFile();
  if (!document) return;

  try {
    const { runOmLang } = loadEngine();
    const result = runOmLang(document.getText());
    if (!result.scene || !result.scene.ops.length) {
      vscode.window.showInformationMessage('This program draws nothing, so there is no SVG to write.');
      return;
    }

    const svgPath = path.join(
      path.dirname(document.fileName),
      `${path.basename(document.fileName, '.om')}.svg`,
    );
    fs.writeFileSync(svgPath, toSvg(result.scene), 'utf8');

    const choice = await vscode.window.showInformationMessage(
      `Wrote ${path.basename(svgPath)}`,
      'Open',
    );
    if (choice === 'Open') {
      await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(svgPath));
    }
  } catch (error) {
    vscode.window.showErrorMessage(`Could not render: ${error.message}`);
  }
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('omlang.runFile', runFile),
    vscode.commands.registerCommand('omlang.renderFile', renderFile),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
