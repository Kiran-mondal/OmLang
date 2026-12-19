import Link from 'next/link';

export const metadata = {
  title: 'Download',
  description:
    'Download the OmLang editor extension, or install the compiler with one command. Free, no account, no subscription.',
  alternates: { canonical: '/download' },
  openGraph: {
    type: 'website',
    url: 'https://omlang.quarry.dpdns.org/download',
    title: 'Download OmLang',
    description:
      'The extension, the one-line install, and every published version. Free, with no account.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Download OmLang' }],
  },
};

// Always the newest release. The asset name never changes, so this link keeps
// working after every update - nothing to re-download by hand.
const UNIVERSAL = 'https://github.com/Kiran-mondal/OmLang/releases/latest/download/omlang.vsix';
const VSIX = '/downloads/omlang-0.5.0.vsix';

// Every published version, newest first. Add a line here when you tag a release.
const VERSIONS = [
  { version: '0.5.0', note: 'a repl, a conformance suite, and a compiler written in OmLang', current: true },
  { version: '0.4.0', note: 'own words, file access' },
  { version: '0.3.1', note: 'squiggles, suggestions, hover, visual mode' },
  { version: '0.3.0', note: 'editor intelligence, break and continue' },
  { version: '0.2.0', note: 'the compiler inside the extension' },
  { version: '0.1.0', note: 'highlighting and Run' },
];

function Code({ children }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-lg border border-[#30363d] bg-[#010409] p-4 font-mono text-[13px] leading-relaxed text-[#a5d6ff]">
      <code>{children}</code>
    </pre>
  );
}

export default function DownloadPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 md:px-6">
      <h1 className="text-3xl font-bold text-[#e6edf3] md:text-4xl">Download OmLang</h1>
      <p className="mt-3 text-[#8b949e]">
        Free, with no account and no subscription. Pick the one that matches how you
        want to write code.
      </p>

      <section className="mt-10 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">Two pictures OmLang drew</h2>
        <p className="mt-2 text-[#8b949e]">
          Neither is a screenshot and neither was made in another program. Both are short
          OmLang programs, turned into SVG by{' '}
          <span className="font-mono text-[#d9f99d]">omlang render</span> while this site is
          built. One is the simplest thing a chart does; the other is the same drawing
          built-ins asked for something bigger.
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <figure className="flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/omlang-simple.svg"
              alt="A bar chart with six amber bars, drawn by an OmLang program"
              width={520}
              height={300}
              className="w-full rounded-lg border border-[#30363d]"
            />
            <figcaption className="mt-3 flex-1 text-sm text-[#8b949e]">
              <span className="font-semibold text-[#e6edf3]">The simple one.</span> Six bars
              from a list of numbers.
            </figcaption>
            <a
              href="https://github.com/Kiran-mondal/OmLang/blob/main/tools/omlang/simple.om"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex w-fit items-center gap-1 rounded text-sm text-[#d9f99d] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6ee7b7]"
            >
              the program that draws it →
            </a>
          </figure>

          <figure className="flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/omlang-scene.svg"
              alt="A night lake: moon, stars, mountains, a sailboat and its reflection, drawn by an OmLang program"
              width={520}
              height={520}
              className="w-full rounded-lg border border-[#30363d]"
            />
            <figcaption className="mt-3 flex-1 text-sm text-[#8b949e]">
              <span className="font-semibold text-[#e6edf3]">The complex one.</span> A night
              lake: bands for the sky, a scatter of stars, a ridge drawn a column at a time, a
              sail built row by row, and the moon&apos;s reflection in the water.
            </figcaption>
            <a
              href="https://github.com/Kiran-mondal/OmLang/blob/main/tools/omlang/scene.om"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex w-fit items-center gap-1 rounded text-sm text-[#d9f99d] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6ee7b7]"
            >
              the program that draws it →
            </a>
          </figure>
        </div>

        <p className="mt-4 text-sm text-[#8b949e]">
          Both rebuild with <span className="font-mono text-[#d9f99d]">bash tools/render-assets.sh</span>.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">2. VS Code extension</h2>
        <p className="mt-2 text-[#8b949e]">
          Highlighting, red squiggles as you type, suggestions, hover help, and a Run
          command. The compiler is inside the extension, so it needs no Python.
        </p>
        <a
          href={UNIVERSAL}
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-[#1f6feb] px-5 font-medium text-white transition-colors hover:bg-[#388bfd] focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
        >
          Download the latest version
        </a>
        <p className="mt-2 text-sm text-[#8b949e]">
          That link always gives the newest build. Bookmark it and you never have to
          look for an update again.
        </p>
        <p className="mt-4 text-sm text-[#8b949e]">
          Then install it, either from the terminal:
        </p>
        <Code>code --install-extension omlang-0.5.0.vsix</Code>
        <p className="mt-3 text-sm text-[#8b949e]">
          or in VS Code: Extensions panel, the <span className="text-[#c9d1d9]">…</span>{' '}
          menu at the top right, <span className="text-[#c9d1d9]">Install from VSIX…</span>.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">3. The command line</h2>
        <p className="mt-2 text-[#8b949e]">
          For Termux, a server, or any editor that can run a command. One line installs
          the compiler:
        </p>
        <Code>
          pip install &quot;git+https://github.com/Kiran-mondal/OmLang.git#subdirectory=compiler&quot;
        </Code>
        <p className="mt-3 text-sm text-[#8b949e]">Then run a program:</p>
        <Code>omlang run main.om</Code>
        <p className="mt-3 text-sm text-[#8b949e]">
          The command needs the VS Code extension installed — that is a deliberate
          restriction, not a mistake. On Termux, install Python and git first:
        </p>
        <Code>pkg install -y python git</Code>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">4. Any other editor</h2>
        <p className="mt-2 text-[#8b949e]">
          Neovim, Sublime, JetBrains, Zed: point the editor&apos;s run command at
          <span className="font-mono text-[#a5d6ff]"> omlang run $FILE</span>, and add
          <span className="font-mono text-[#a5d6ff]"> .om</span> as a file type.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">2. VS Code extension</h2>
        <p className="mt-2 text-[#8b949e]">
          Highlighting, red squiggles as you type, suggestions, hover help, and a Run
          command. The compiler is inside the extension, so it needs no Python.
        </p>
        <a
          href={UNIVERSAL}
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-[#1f6feb] px-5 font-medium text-white transition-colors hover:bg-[#388bfd] focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
        >
          Download the latest version
        </a>
        <p className="mt-2 text-sm text-[#8b949e]">
          That link always gives the newest build. Bookmark it and you never have to
          look for an update again.
        </p>
        <p className="mt-4 text-sm text-[#8b949e]">
          Then install it, either from the terminal:
        </p>
        <Code>code --install-extension omlang-0.5.0.vsix</Code>
        <p className="mt-3 text-sm text-[#8b949e]">
          or in VS Code: Extensions panel, the <span className="text-[#c9d1d9]">…</span>{' '}
          menu at the top right, <span className="text-[#c9d1d9]">Install from VSIX…</span>.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">3. The command line</h2>
        <p className="mt-2 text-[#8b949e]">
          For Termux, a server, or any editor that can run a command. One line installs
          the compiler:
        </p>
        <Code>
          pip install &quot;git+https://github.com/Kiran-mondal/OmLang.git#subdirectory=compiler&quot;
        </Code>
        <p className="mt-3 text-sm text-[#8b949e]">Then run a program:</p>
        <Code>omlang run main.om</Code>
        <p className="mt-3 text-sm text-[#8b949e]">
          The command needs the VS Code extension installed — that is a deliberate
          restriction, not a mistake. On Termux, install Python and git first:
        </p>
        <Code>pkg install -y python git</Code>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">4. Any other editor</h2>
        <p className="mt-2 text-[#8b949e]">
          Neovim, Sublime, JetBrains, Zed: point the editor&apos;s run command at
          <span className="font-mono text-[#a5d6ff]"> omlang run $FILE</span>, and add
          <span className="font-mono text-[#a5d6ff]"> .om</span> as a file type.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">
          Learning it with an AI assistant
        </h2>
        <p className="mt-2 text-[#8b949e]">
          Paste this one link into any AI chat — ChatGPT, Claude, Gemini, Perplexity — and it
          can read what OmLang is, its keywords, its limits and where the specification lives.
          No account, no prompt to memorise.
        </p>
        <a
          href="/llms.txt"
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#30363d] px-4 py-2 font-mono text-sm text-[#d9f99d] transition-colors hover:border-[#6ee7b7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6ee7b7]"
        >
          omolang.quarry.dpdns.org/llms.txt
        </a>
        <p className="mt-3 text-sm text-[#8b949e]">
          It is a plain text file written for machines to read, and for you to check — nothing
          in it is hidden.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-[#30363d] bg-[#0d1117] p-6">
        <h2 className="text-xl font-semibold text-[#e6edf3]">Every version</h2>
        <p className="mt-2 text-[#8b949e]">
          The newest build is the one above. If you need a particular version — to match
          a tutorial, or because an update broke something — take it from here.
        </p>
        <ul className="mt-4 divide-y divide-[#30363d]">
          {VERSIONS.map((entry) => (
            <li key={entry.version} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <span className="font-mono text-[#e6edf3]">{entry.version}</span>
                {entry.current && (
                  <span className="ml-2 rounded bg-[#238636] px-2 py-0.5 text-xs text-white">
                    latest
                  </span>
                )}
                <span className="ml-3 text-sm text-[#8b949e]">{entry.note}</span>
              </div>
              <a
                href={`https://github.com/Kiran-mondal/OmLang/releases/tag/v${entry.version}`}
                className="text-sm text-[#58a6ff] underline-offset-2 hover:underline"
              >
                Download {entry.version}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-[#8b949e]">
          A release is only published after the engine tests, the compiler tests and the
          production build all pass, so every version here has been checked.
        </p>
      </section>

      <p className="mt-8 text-sm text-[#8b949e]">
        Not on the Marketplace yet — that needs a Microsoft publisher account and an Azure
        DevOps token. The extension here is the same build, installed from a file.
      </p>
    </main>
  );
}
