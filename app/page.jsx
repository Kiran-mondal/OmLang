'use client';

import { useEffect, useRef, useState } from 'react';
import Header from '../components/Header';
import Editor from '../components/Editor';
import Terminal from '../components/Terminal';
import Canvas from '../components/Canvas';
import { highlightCode } from '../lib/highlight';

export default function Home() {
  const [files, setFiles] = useState([{ name: 'main.om', code: 'say "Hello World"\nrepeat x = 1 to 3 {\n  say "OmLang " + x\n}' }]);
  const [activeIndex, setActiveIndex] = useState(0);
  
  const [output, setOutput] = useState('');
  // Input comes from the terminal, like every other language: the lines typed
  // here are handed to the program, and the program is re-run with one more
  // line each time it asks.
  const [stdinLines, setStdinLines] = useState([]);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [scene, setScene] = useState(null);
  // After a run that drew something, the picture takes the editor's place.
  const [showVisual, setShowVisual] = useState(false);
  // The editor paints first; the compiler arrives in its own chunk a moment later.
  const [engineReady, setEngineReady] = useState(false);
  const engineRef = useRef(null);
  const loaderRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    import('../lib/omlang/Engine')
      .then((engine) => {
        if (cancelled) return;
        engineRef.current = engine;
        setEngineReady(true);
      })
      .catch(() => {
        if (!cancelled) setEngineReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadEngine = async () => {
    if (engineRef.current) return engineRef.current;
    const engine = await import('../lib/omlang/Engine');
    engineRef.current = engine;
    setEngineReady(true);
    return engine;
  };
  const [isError, setIsError] = useState(false); // Track error state for Terminal styling
  const [isSaving, setIsSaving] = useState(false);

  const activeFile = files[activeIndex] || files[0];

  const updateCode = (newCode) => {
    const updatedFiles = [...files];
    updatedFiles[activeIndex].code = newCode;
    setFiles(updatedFiles);
  };

  const renameFile = (index, newName) => {
    const updatedFiles = [...files];
    updatedFiles[index].name = newName;
    setFiles(updatedFiles);
  };

  const addNewFile = () => {
    const newFileName = `test${files.length + 1}.om`;
    setFiles([...files, { name: newFileName, code: '' }]);
    setActiveIndex(files.length);
  };

  const handleRun = async () => {
    const safeName = activeFile?.name || 'main.om';
    setStdinLines([]);
    setPendingPrompt(null);
    setInputValue('');
    
    if (!safeName.toLowerCase().endsWith('.om')) {
      setIsError(true);
      setOutput(`[Security Alert] Execution Blocked!\nThe OmLang Engine is strictly locked to run only '.om' language files.\nFile '${safeName}' is not supported.`);
      setIsError(true);
      return;
    }
    
    // `use "name"` resolves to another open file with that name, or to a
    // built-in module when no tab matches.
    if (!engineRef.current) {
      setOutput(`Compiling ${safeName}...\n\nLoading the OmLang compiler, one moment...`);
      setIsError(false);
    }
    const { runOmLang, loadModuleSource, createModuleLoader } = await loadEngine();

    const loader = createModuleLoader((path) => {
      const wanted = path.replace(/\.om$/, '').split('/').pop();
      const file = files.find((entry) => entry.name.replace(/\.om$/, '') === wanted);
      if (!file) return null;
      try {
        return loadModuleSource(file.code, { loadModule: loader });
      } catch {
        return null;
      }
    });

    loaderRef.current = loader;

    // Fetch only the modules this program names, before running it. A program
    // that says `use "reckon"` never downloads the periodic table, the
    // heritage texts or the shape library — they stay on the server.
    try {
      const { loadFor } = await import('../lib/omlang/Modules');
      await loadFor(activeFile?.code || '');
    } catch {
      // a module that cannot be fetched is reported by the engine itself
    }

    // Process the execution payload from the updated Engine
    runSource(activeFile?.code || '', [], loader);
  };

  // Run the program with the input typed so far. If it stops to ask, the
  // terminal shows the prompt and waits; answering runs it again with one more
  // line, which is how a synchronous engine gets interactive input.
  const runSource = (code, lines, loader) => {
    const { runOmLang } = engineRef.current;
    const executionData = runOmLang(code, { loadModule: loader, stdin: lines });
    const drew = executionData.scene && executionData.scene.ops.length ? executionData.scene : null;
    setScene(drew);
    setShowVisual(Boolean(drew));

    if (executionData.needsInput) {
      setIsError(false);
      setPendingPrompt(executionData.prompt || 'input');
      setOutput(`Compiling main.om...\n\n${executionData.prompt ? executionData.prompt + ' ' : ''}`);
      return;
    }

    setPendingPrompt(null);
    if (executionData.success) {
      setIsError(false);
      setOutput(`Compiling main.om...\n\n${executionData.result}`);
    } else {
      setIsError(true);
      setOutput(`Compiling main.om...\n\n${executionData.error}`);
    }
  };

  const handleInputSubmit = (event) => {
    event.preventDefault();
    const answer = inputValue;
    const lines = [...stdinLines, answer];
    setStdinLines(lines);
    setInputValue('');
    runSource(activeFile?.code || '', lines, loaderRef.current);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const safeName = activeFile?.name || 'main.om';
    const safeCode = activeFile?.code || '';

    try {
      const response = await fetch('/api/save-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: safeName, code: safeCode })
      });
      const data = await response.json();
      
      if (response.ok) {
        setIsError(false);
        setOutput(`\n--- CLOUD SYNC ---\n[Success] '${safeName}' saved to Neon DB\nSnippet ID: ${data.data?.id || 'N/A'}\n------------------\n\n` + (data.output || output));
      } else {
        setIsError(true);
        setOutput(`\n--- CLOUD SYNC ---\n[Error] ${data.error || data.output}\n------------------\n\n` + output);
      }
    } catch (error) {
      setIsError(true);
      setOutput(`\n--- CLOUD SYNC ---\n[Error] Network failure.\n------------------\n\n` + output);
      setIsError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto bg-[#0d1117] font-sans text-[#c9d1d9] sm:overflow-hidden">
      {/* The page is an editor, so the heading is for screen readers and
          search engines rather than something to look at. */}
      <h1 className="sr-only">OmLang — write and run an OmLang program in your browser</h1>
      <Header handleSave={handleSave} isSaving={isSaving} handleRun={handleRun} />
      
      {showVisual && scene ? (
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden" aria-label="Visual output">
          <div className="flex items-center justify-between border-b border-[#30363d] px-4 py-2">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e6edf3]">
                Visual Output
              </h2>
              <span className="text-xs text-[#8b949e]">
                {scene.width} x {scene.height}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowVisual(false)}
              className="flex h-11 items-center gap-2 rounded-lg border border-[#30363d] px-4 text-sm text-[#c9d1d9] transition-colors hover:border-[#58a6ff] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
            >
              <span aria-hidden="true">&#8592;</span> Back to code
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4">
            <Canvas scene={scene} expanded />
          </div>
        </section>
      ) : (
        <>
          <div className="flex min-h-[55vh] flex-1 overflow-hidden sm:min-h-0">
            <Editor
              files={files}
              activeIndex={activeIndex}
              setActiveIndex={setActiveIndex}
              addNewFile={addNewFile}
              renameFile={renameFile}
              updateCode={updateCode}
              highlightCode={highlightCode}
            />
          </div>

          {scene && (
            <button
              type="button"
              onClick={() => setShowVisual(true)}
              className="group relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
              aria-label="Show the visual output full size"
            >
              <Canvas scene={scene} />
              <span className="absolute right-3 top-3 rounded bg-[#161b22]/90 px-2 py-1 text-xs text-[#c9d1d9] opacity-0 transition-opacity group-hover:opacity-100">
                Full size
              </span>
            </button>
          )}
        </>
      )}

      <Terminal
        fileName={activeFile?.name || 'main.om'}
        output={output}
        isError={isError}
        engineReady={engineReady}
        pendingPrompt={pendingPrompt}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onInputSubmit={handleInputSubmit}
      />

      {/* Real text, not just an editor: a search engine sees a page about a
          language only if the page says something about it. */}
      <section className="border-t border-[#30363d] bg-[#010409] px-4 py-10 md:px-8">
        <div className="mx-auto max-w-3xl space-y-6 text-sm leading-relaxed text-[#8b949e] md:text-base">
          <h2 className="text-xl font-bold text-[#e6edf3] md:text-2xl">
            What OmLang is
          </h2>
          <p>
            OmLang is a small programming language you can run in a browser tab or
            from a terminal. It has no install step in the browser: the editor above
            compiles and runs your program as you type, and the same language runs on
            your machine through one command.
          </p>
          <p>
            Every keyword is its own word. Where other languages say <code className="text-[#e6edf3]">if</code>,
            OmLang says <code className="text-[#e6edf3]">when</code>; where they say <code className="text-[#e6edf3]">print</code>,
            it says <code className="text-[#e6edf3]">say</code>; a function is a <code className="text-[#e6edf3]">craft</code> and it
            returns with <code className="text-[#e6edf3]">give</code>. Only <code className="text-[#e6edf3]">and</code>, <code className="text-[#e6edf3]">or</code> and
            <code className="text-[#e6edf3]">not</code> are shared with other languages, because there is no honest
            alternative for them.
          </p>
          <h2 className="pt-2 text-xl font-bold text-[#e6edf3] md:text-2xl">
            What it can do without a library
          </h2>
          <p>
            Matrices are part of the language, not a package: the product, a bias
            added to every row, a scale, and a function applied to every cell. That is
            enough to write a small neural network in a dozen lines. Charts, turtle
            graphics and a shape library draw straight to the canvas — stars, rings,
            wedges and arrows, so a program can plot a sine wave or build a rosette
            without trigonometry of its own. There are modules for numbers and
            trigonometry, random numbers, text, lists, colour, geometry, the periodic
            table with 118 elements, physics constants, statistics, and the common
            molecules and chemical reactions.
          </p>
          {/* Drawn by OmLang itself, from its own atoms module. */}
          <img
            src="/omlang-atoms.svg"
            alt="Sixteen elements drawn from OmLang's periodic table module, coloured by family"
            className="w-full rounded-lg border border-[#30363d]"
            width="760"
            height="300"
          />
          {/* Drawn by OmLang with its own shape library: stars, rings and wedges. */}
          <img
            src="/omlang-glyph.svg"
            alt="A rosette of twelve stars, three rings and eight wedges, drawn with OmLang's shape module"
            className="w-full max-w-md rounded-lg border border-[#30363d]"
            width="560"
            height="560"
          />
          <h2 className="pt-2 text-xl font-bold text-[#e6edf3] md:text-2xl">
            Two engines, one answer
          </h2>
          <p>
            OmLang runs on two independent engines: one in your browser and one in the
            terminal. Both are tested against the same conformance programs on every
            change, so a program that works in the editor works on your machine, and
            the other way round.
          </p>
          <p>
            Part of the language is now written in OmLang itself. An interpreter
            written in OmLang reads and runs OmLang programs, and its output is
            compared with the compiler's line by line.
          </p>
          <p className="pt-2">
            <a className="text-[#58a6ff] underline" href="/download">Download the editor extension</a>
            {' · '}
            <a className="text-[#58a6ff] underline" href="/projects">See what has been built with it</a>
          </p>
        </div>
      </section>
    </div>
  );
}
