"use client";
import { useState } from 'react';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/download', label: 'Download' },
  { href: '/projects', label: 'My Projects' },
  { href: '/vs', label: 'OmLang or OM Lang?' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="relative z-50 flex h-16 shrink-0 items-center justify-between border-b border-[#30363d] bg-[#0d1117] px-4 md:px-6">
      <a
        href="/"
        className="flex h-11 items-center rounded px-1 text-xl font-bold tracking-wide text-[#c9d1d9] transition-colors duration-300 hover:text-white focus-visible:text-white"
        aria-label="OmLang home"
      >
        OMLANG
      </a>

      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center rounded-lg text-2xl text-[#c9d1d9] transition-colors hover:bg-[#161b22] hover:text-[#58a6ff] md:hidden"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
      >
        {isOpen ? '✕' : '☰'}
      </button>

      <ul className="hidden items-center gap-8 md:flex">
        {LINKS.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              className="group relative rounded py-1 font-medium text-[#c9d1d9] transition-colors duration-300 hover:text-white"
            >
              {link.label}
              <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-[#58a6ff] shadow-[0_0_8px_#58a6ff] transition-all duration-300 group-hover:w-full" />
            </a>
          </li>
        ))}
      </ul>

      {isOpen && (
        <>
          {/* Tapping anywhere outside the panel closes it. */}
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-x-0 bottom-0 top-16 z-40 cursor-default bg-black/40 md:hidden"
            onClick={() => setIsOpen(false)}
          />
          <ul
            id="mobile-menu"
            className="absolute inset-x-0 top-16 z-50 flex flex-col border-b border-[#30363d] bg-[#0d1117] py-2 shadow-[0_10px_30px_rgba(0,0,0,0.6)] md:hidden"
          >
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="flex h-12 items-center justify-center text-base font-medium text-[#c9d1d9] transition-colors hover:bg-[#161b22] hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  );
}
