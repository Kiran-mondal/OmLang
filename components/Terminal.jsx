import { useEffect, useRef } from 'react';

// A report the visitor chooses to send. Nothing leaves the browser until they
// click: the link opens a GitHub issue with the error text filled in, and the
// program itself is never included.
const REPORT_URL = 'https://github.com/Kiran-mondal/OmLang/issues/new';

function reportLink(output) {
  const body = [
    '### What happened',
    '',
    '<!-- what you expected, and what you got -->',
    '',
    '### The exact error text',
    '',
    '```',
    String(output || '').slice(0, 1500),
    '```',
    '',
    '### Where did it happen',
    'The web IDE',
    '',
    '### Which engine',
    'Browser engine (IDE or extension)',
  ].join('\n');
  const params = new URLSearchParams({
    template: 'bug_report.yml',
    title: '[bug] ',
    body,
  });
  return `${REPORT_URL}?${params.toString()}`;
}

export default function Terminal({
  fileName,
  output,
  isError,
  engineReady = true,
  pendingPrompt = null,
  inputValue = '',
  onInputChange,
  onInputSubmit,
}) {
  const inputRef = useRef(null);

  // When the program asks something, the cursor goes to the terminal line.
  useEffect(() => {
    if (pendingPrompt !== null && inputRef.current) {
      inputRef.current.focus();
    }
  }, [pendingPrompt]);

  const safeFileName = fileName || 'main.om';
  const safeOutput = output || 'Awaiting execution…';
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [output]);

  return (
    <section className="flex h-60 shrink-0 flex-col border-t border-[#30363d] bg-[#010409] sm:h-72" aria-label="Terminal output">
      <div className="flex items-center gap-2 border-b border-[#30363d] px-4">
        <h2 className="border-b-2 border-[#58a6ff] py-2 text-xs font-semibold uppercase tracking-wider text-[#e6edf3]">
          Terminal Output
        </h2>
        <span
          className={`mb-0.5 h-1.5 w-1.5 rounded-full ${
            !engineReady ? 'bg-[#d29922]' : isError ? 'bg-[#f85149]' : 'bg-[#3fb950]'
          }`}
          aria-hidden="true"
        />
        <span className="mb-0.5 text-xs text-[#8b949e]">
          {!engineReady ? 'loading compiler' : isError ? 'error' : 'ready'}
        </span>
        {isError && (
          <a
            href={reportLink(output)}
            target="_blank"
            rel="noreferrer"
            className="ml-auto mb-0.5 rounded px-2 py-1 text-xs text-[#8b949e] underline-offset-2 hover:text-[#e6edf3] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
          >
            Report this problem
          </a>
        )}
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-relaxed sm:text-sm">
        <div className="whitespace-pre-wrap break-words pb-2 text-[#a5d6ff]">
          <span className="text-[#4ade80]">volt@desktop</span>
          <span className="text-[#8b949e]">:</span>
          <span className="text-[#58a6ff]">~/omlang</span>
          <span className="text-[#8b949e]">$ </span>
          {/* Kept together so the command never breaks in the middle of the filename. */}
          <span className="whitespace-nowrap">om compile {safeFileName} --release</span>
          {'\n\n'}
          <span aria-live="polite" className={isError ? 'font-semibold text-[#f85149]' : 'text-[#e6edf3]'}>
            {safeOutput}
          </span>
          {pendingPrompt !== null && (
            <form onSubmit={onInputSubmit} className="mt-2 flex items-center gap-2">
              <span className="shrink-0 text-[#4ade80]">&gt;</span>
              <input
                ref={inputRef}
                value={inputValue}
                onChange={(event) => onInputChange(event.target.value)}
                aria-label={pendingPrompt || 'input'}
                placeholder={pendingPrompt || 'type an answer and press Enter'}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="min-w-0 flex-1 rounded border border-[#30363d] bg-[#0d1117] px-2 py-1 font-mono text-[13px] text-[#e6edf3] placeholder:text-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded bg-[#238636] px-3 py-1 text-xs font-semibold text-white hover:bg-[#2ea043]"
              >
                Send
              </button>
            </form>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </section>
  );
}
