const vscode = require('vscode');
const path = require('path');

function settings() {
  const config = vscode.workspace.getConfiguration('omlang');
  return {
    python: config.get('pythonPath', 'python3'),
    compiler: config.get('compilerPath', ''),
  };
}

/** Quote a path for the shell, on either platform. */
function quote(value) {
  const escaped = String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

/** Build the command line, running from the compiler folder when one is set. */
function buildCommand(python, compiler, args) {
  const run = `${python} -m omlang ${args}`;
  return compiler ? `cd ${quote(compiler)} && ${run}` : run;
}

function activeOmFile() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'omlang') {
    vscode.window.showWarningMessage('Open an OmLang (.om) file first.');
    return null;
  }
  return editor.document;
}

async function runFile() {
  const document = activeOmFile();
  if (!document) return;
  if (document.isDirty) await document.save();

  const { python, compiler } = settings();
  const terminal =
    vscode.window.terminals.find((t) => t.name === 'OmLang') ||
    vscode.window.createTerminal('OmLang');

  terminal.show();
  terminal.sendText(buildCommand(python, compiler, `run ${quote(document.fileName)}`));
}

async function renderFile() {
  const document = activeOmFile();
  if (!document) return;
  if (document.isDirty) await document.save();

  const { python, compiler } = settings();
  const svg = path.join(
    path.dirname(document.fileName),
    `${path.basename(document.fileName, '.om')}.svg`,
  );

  const terminal =
    vscode.window.terminals.find((t) => t.name === 'OmLang') ||
    vscode.window.createTerminal('OmLang');

  terminal.show();
  terminal.sendText(buildCommand(python, compiler, `render ${quote(document.fileName)} -o ${quote(svg)}`));
  vscode.window.showInformationMessage(`Rendering ${path.basename(svg)}…`);
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('omlang.runFile', runFile),
    vscode.commands.registerCommand('omlang.renderFile', renderFile),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
