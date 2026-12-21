const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

const { toSvg } = require('./scene-svg');
const intelligence = require('./intelligence');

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

// -- editor intelligence -------------------------------------------------

function refreshDiagnostics(document, collection) {
  if (document.languageId !== 'omlang') return;
  let engine;
  try {
    engine = loadEngine();
  } catch {
    return;
  }
  const found = intelligence.diagnostics(engine, document.getText());
  collection.set(
    document.uri,
    found.map((item) => {
      const line = document.lineAt(Math.min(item.line, document.lineCount - 1));
      const range = new vscode.Range(
        item.line,
        Math.min(item.startChar, line.text.length),
        item.line,
        Math.min(item.endChar, line.text.length),
      );
      const severity =
        item.severity === 'warning'
          ? vscode.DiagnosticSeverity.Warning
          : vscode.DiagnosticSeverity.Error;
      const diagnostic = new vscode.Diagnostic(range, item.message, severity);
      diagnostic.source = 'omlang';
      return diagnostic;
    }),
  );
}

function activate(context) {
  // Ask GitHub once a day whether a newer release exists. Silent on failure,
  // and nothing about the user leaves the machine.
  try {
    require('./updater').checkForUpdate(context, vscode);
  } catch (error) {
    // an update check must never stop the extension from starting
  }

  const collection = vscode.languages.createDiagnosticCollection('omlang');
  context.subscriptions.push(collection);

  context.subscriptions.push(
    vscode.commands.registerCommand('omlang.runFile', runFile),
    vscode.commands.registerCommand('omlang.renderFile', renderFile),
  );

  // Red squiggles as you type, and once for whatever is already open.
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => refreshDiagnostics(doc, collection)),
    vscode.workspace.onDidChangeTextDocument((event) => refreshDiagnostics(event.document, collection)),
  );
  vscode.workspace.textDocuments.forEach((doc) => refreshDiagnostics(doc, collection));

  // Suggestions and hover help.
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      { language: 'omlang' },
      {
        provideCompletionItems(document, position) {
          const word = document.getText(
            new vscode.Range(position.line, 0, position.line, position.character),
          );
          const typed = (word.match(/[A-Za-z_][A-Za-z0-9_]*$/) || [''])[0];
          return intelligence.completions(document.getText(), typed).map((entry) => {
            const item = new vscode.CompletionItem(entry.label, vscode.CompletionItemKind.Text);
            item.detail = entry.detail;
            item.documentation = entry.detail;
            return item;
          });
        },
      },
      '',
    ),
    vscode.languages.registerHoverProvider(
      { language: 'omlang' },
      {
        provideHover(document, position) {
          const range = document.getWordRangeAtPosition(position, /[A-Za-z_][A-Za-z0-9_]*/);
          if (!range) return null;
          const help = intelligence.hover(document.getText(range));
          if (!help) return null;
          return new vscode.Hover(new vscode.MarkdownString(help), range);
        },
      },
    ),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
