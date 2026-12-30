export default function Header({ handleSave, isSaving, handleRun }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#30363d] bg-[#010409] px-3 py-2.5 md:px-4 md:py-3">

      {/* Title. STUDIO is dropped below 640px so the row never crowds. */}
      <div className="flex min-w-0 items-center gap-2">
        {/* The same mark as the favicon and the extension icon: one logo
            everywhere, so it is recognised at a glance. */}
        <svg
          className="h-6 w-6 shrink-0 md:h-7 md:w-7"
          viewBox="0 0 800 800"
          fill="none"
          stroke="#00f2fe"
          strokeWidth="34"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M 280 250 C 420 250, 420 380, 350 400 C 450 420, 450 580, 280 580" />
          <path d="M 220 400 L 280 400" />
          <path d="M 350 400 Q 520 400, 550 500 L 550 580" />
          <path d="M 480 580 L 580 580" />
          <path d="M 400 200 Q 450 240, 500 200" />
          <circle cx="450" cy="120" r="22" fill="#00f2fe" stroke="none" />
        </svg>
        {/* The brand is not the page heading: the page has its own h1. */}
        <span className="truncate text-sm font-extrabold tracking-wide text-[#58a6ff] md:text-xl md:tracking-wider">
          OmLang <span className="hidden sm:inline">Studio</span>
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex h-11 items-center gap-1.5 rounded-lg border border-[#363b42] bg-[#21262d] px-3 text-xs font-semibold text-[#c9d1d9] transition-colors hover:border-[#8b949e] hover:bg-[#30363d] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:gap-2 md:px-4 md:text-sm"
        >
          <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className="hidden md:inline">{isSaving ? 'Saving…' : 'Sync Cloud'}</span>
          <span className="md:hidden">{isSaving ? '…' : 'Sync'}</span>
        </button>

        <button
          type="button"
          onClick={handleRun}
          className="flex h-11 items-center gap-1.5 rounded-lg bg-[#238636] px-4 text-xs font-semibold text-white shadow-[0_0_10px_rgba(35,134,54,0.2)] transition-colors hover:bg-[#2ea043] active:scale-[0.98] md:h-9 md:gap-2 md:px-5 md:text-sm"
        >
          <svg className="h-4 w-4 shrink-0" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
          </svg>
          Run
        </button>
      </div>
    </div>
  );
}
