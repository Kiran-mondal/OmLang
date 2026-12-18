import { useEffect, useRef } from 'react';

export default function Terminal({ fileName, output, isError, engineReady = true }) {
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
          <div ref={bottomRef} />
        </div>
      </div>
    </section>
  );
}
