export const metadata = {
  title: 'OmLang or OM Lang? Which one you are looking for',
  description:
    'Two different programming languages share the name OmLang and the .om file extension. This page says which is which, so you can tell them apart in one minute.',
  alternates: { canonical: '/vs' },
  openGraph: {
    type: 'website',
    url: 'https://omlang.quarry.dpdns.org/vs',
    title: 'OmLang or OM Lang? Which one you are looking for',
    description:
      'Two projects share the name and the .om extension. Here is how to tell them apart.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'OmLang or OM Lang' }],
  },
};

const ROWS = [
  ['Website', 'omlang.quarry.dpdns.org', 'om-lang.com'],
  ['What it is', 'a small language for learning, matrices and drawing', 'a statically typed, multilingual language'],
  ['Keywords', 'English-like words of its own: say, craft, give, when', 'English, Hinglish, Hindi and other Indian languages'],
  ['Typing', 'dynamic — a value knows its own type', 'static — every variable has a declared type'],
  ['Runs in', 'a browser tab, a terminal, VS Code', 'a terminal on a PC, or an Android app'],
  ['Command', 'omlang run main.om', './omlang -b english -f main.om'],
  ['Built in', 'matrices with determinant, charts, turtle graphics', 'structs, interfaces, enums, methods'],
  ['Price', 'free, no account', 'free'],
];

export default function VersusPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 md:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[#e6edf3] md:text-4xl">
        OmLang or OM Lang?
      </h1>
      <p className="mt-4 text-[#8b949e]">
        Two different programming languages share the name OmLang and the{' '}
        <code className="rounded bg-[#161b22] px-1.5 py-0.5 text-[#c9d1d9]">.om</code> file
        extension. If you searched for one and landed on the other, this page tells you which is
        which in a minute.
      </p>

      <div className="mt-8 overflow-hidden rounded-lg border border-[#30363d]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#161b22] text-[#c9d1d9]">
              <th className="px-4 py-3 font-semibold"></th>
              <th className="px-4 py-3 font-semibold text-[#58a6ff]">OmLang (this site)</th>
              <th className="px-4 py-3 font-semibold text-[#8b949e]">OM Lang (om-lang.com)</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, mine, theirs]) => (
              <tr key={label} className="border-t border-[#30363d]">
                <td className="px-4 py-3 text-[#8b949e]">{label}</td>
                <td className="px-4 py-3 text-[#e6edf3]">{mine}</td>
                <td className="px-4 py-3 text-[#8b949e]">{theirs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-[#e6edf3]">The quick test</h2>
      <p className="mt-3 text-[#8b949e]">
        Run the file and read the error, if there is one. This OmLang says{' '}
        <code className="rounded bg-[#161b22] px-1.5 py-0.5 text-[#c9d1d9]">
          [OmLang Syntax Error] line 3, column 5
        </code>
        . The other one does not. Or look at the first line of the program: if it starts with{' '}
        <code className="rounded bg-[#161b22] px-1.5 py-0.5 text-[#c9d1d9]">craft</code> or{' '}
        <code className="rounded bg-[#161b22] px-1.5 py-0.5 text-[#c9d1d9]">say</code>, it is this
        one.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-[#e6edf3]">Why the same name?</h2>
      <p className="mt-3 text-[#8b949e]">
        Nothing clever: two people picked a short name that sounds good, years apart. Neither is a
        copy of the other, and neither owns the name. This page exists only so that a search does
        not waste your time.
      </p>

      <div className="mt-10 flex flex-wrap gap-3">
        <a
          href="/download"
          className="rounded-md bg-[#238636] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2ea043]"
        >
          Download this OmLang
        </a>
        <a
          href="/"
          className="rounded-md border border-[#30363d] px-5 py-2.5 text-sm font-semibold text-[#c9d1d9] transition-colors hover:border-[#8b949e]"
        >
          See what it does
        </a>
      </div>
    </main>
  );
}
