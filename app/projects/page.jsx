export const metadata = {
  title: 'Projects',
  description:
    'Things built by the same author as OmLang: Password Guard, Pachisi and the rest - small web apps and games written along the way, all free to try out.',
  alternates: { canonical: '/projects' },
  openGraph: {
    type: 'website',
    url: 'https://omlang.quarry.dpdns.org/projects',
    title: 'Projects by Kiran Mondal',
    description: 'Web apps and games built alongside OmLang.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Projects' }],
  },
};

// Animated Background Component matching the IDE/Editor Theme
const IDEBackground = () => (
  <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#0d1117]">
    {/* Animated glowing tech-orbs */}
    <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#58a6ff] rounded-full mix-blend-screen filter blur-[120px] opacity-20 animate-pulse"></div>
    <div className="absolute bottom-[-10%] right-[-10%] w-[30rem] h-[30rem] bg-[#238636] rounded-full mix-blend-screen filter blur-[120px] opacity-10 animate-pulse" style={{ animationDelay: '2s' }}></div>
    
    {/* Subtle animated editor grid */}
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#30363d_1px,transparent_1px),linear-gradient(to_bottom,#30363d_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_20%,#000_70%,transparent_100%)] opacity-30"></div>
  </div>
);

export default function ProjectsPreviewPage() {
  // Project data list including the newly added Pachisi project
  const allProjects = [
    {
      id: "password-guard",
      title: "Password Guard",
      desc: "Advanced AI-powered password protection & vault management tool with 3D Cyber UI.",
      live: "https://passwordguard.quarry.dpdns.org",
      code: "https://github.com/Kiran-mondal/Password-Guard",
      svg: (
        <svg width="32" height="32" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="512" height="512" rx="120" fill="#58a6ff"/>
            <path d="M256 80L120 140V240C120 330 176 407 256 432C336 407 392 330 392 240V140L256 80Z" fill="#0d1117"/>
            <circle cx="256" cy="255" r="70" fill="#58a6ff"/>
            <rect x="235" y="240" width="42" height="75" rx="8" fill="#0d1117"/>
        </svg>
      )
    },
    {
      id: "pachisi",
      title: "Pachisi",
      desc: "Play the ancient Indian epic board game of strategy, heritage, and royal culture.",
      live: "https://pachisi.quarry.dpdns.org",
      code: "https://github.com/Kiran-mondal",
      svg: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
          <defs>
            <mask id="pasha-hole">
              <rect width="512" height="512" fill="white" />
              <circle cx="256" cy="256" r="32" fill="black" />
            </mask>
          </defs>
          <g mask="url(#pasha-hole)" fill="#dc2626">
            <rect x="232" y="16" width="48" height="480" rx="12" />
            <rect x="232" y="16" width="48" height="480" rx="12" transform="rotate(45 256 256)" />
            <rect x="232" y="16" width="48" height="480" rx="12" transform="rotate(90 256 256)" />
            <rect x="232" y="16" width="48" height="480" rx="12" transform="rotate(135 256 256)" />
            <circle cx="256" cy="256" r="168" fill="none" stroke="#dc2626" strokeWidth="48" />
            <circle cx="256" cy="256" r="56" fill="none" stroke="#dc2626" strokeWidth="48" />
          </g>
        </svg>
      )
    },
    {
      id: "zendrift",
      title: "ZenDrift",
      desc: "Dynamic performance tracking system built for an engaging and smooth web experience.",
      live: "https://zendrift.quarry.dpdns.org",
      code: "https://github.com/Kiran-mondal",
      svg: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
          <path d="M 120 390 C 120 270, 392 350, 392 210 C 392 130, 310 90, 256 90" fill="none" stroke="#58a6ff" strokeWidth="45" strokeLinecap="round" />
          <circle cx="256" cy="90" r="45" fill="#58a6ff" />
        </svg>
      )
    },
    {
      id: "chaturanga",
      title: "Chaturanga",
      desc: "Interactive web-based application focused on deep logic, planning, and strategy.",
      live: "https://chaturanga.quarry.dpdns.org",
      code: "https://github.com/Kiran-mondal",
      svg: (
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" width="32" height="32">
          <circle cx="50" cy="50" r="48" fill="#d97706" stroke="#0d1117" strokeWidth="2" />
          <path d="M50 20 L75 55 L50 80 L25 55 Z" fill="#0d1117" />
        </svg>
      )
    },
    {
      id: "omlang",
      title: "Omlang",
      desc: "A modern language and communication-focused platform with an intuitive user interface.",
      live: "https://omlang.quarry.dpdns.org",
      code: "https://github.com/Kiran-mondal",
      svg: null
    },
    {
  id: "triscout",
  title: "TriScout",
  desc: "An advanced defensive cybersecurity tool designed for passive vulnerability assessments and automated reporting.",
  live: "https://triscout.quarry.dpdns.org/",
  code: "https://github.com/Kiran-mondal/tri-scout",
  svg: (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 100 100" 
      width="34" 
      height="34"
    >
      <g fill="none" stroke="#66ED1E" strokeLinecap="round" strokeLinejoin="round">
        {/* Outer Thin Hexagon */}
        <polygon points="50,2 91.6,26 91.6,74 50,98 8.4,74 8.4,26" strokeWidth="1.5" />
        
        {/* Inner Thick Hexagon */}
        <polygon points="50,10 84.6,30 84.6,70 50,90 15.4,70 15.4,30" strokeWidth="3" />

        {/* Inner Grid Lines */}
        <g strokeWidth="2.5">
          {/* Diagonal Lines (\ direction) */}
          <line x1="15.4" y1="30" x2="84.6" y2="70" />
          <line x1="32.7" y1="20" x2="84.6" y2="50" />
          <line x1="15.4" y1="50" x2="67.3" y2="80" />

          {/* Diagonal Lines (/ direction) */}
          <line x1="15.4" y1="50" x2="67.3" y2="20" />
          <line x1="32.7" y1="80" x2="84.6" y2="50" />
        </g>
      </g>
    </svg>
  )
    }
    
  ];

  // Hide the current active project (OmLang)
  const visibleProjects = allProjects.filter(p => p.id !== "omlang");

  return (
    // Main container with relative positioning for background layering
    <div className="relative min-h-full flex-1 overflow-hidden pb-16 font-sans text-[#c9d1d9]">
      
      {/* Insert Animated Background */}
      <IDEBackground />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-12 text-center">
        
        {/* Profile Section */}
        <header className="mx-auto mb-14 flex max-w-2xl flex-col items-center rounded-2xl border border-[#30363d] bg-[#161b22]/80 p-8 shadow-lg backdrop-blur-md">
          <img 
            src="https://github.com/Kiran-mondal.png" 
            alt="Kiran Mondal" 
            className="mb-5 h-24 w-24 rounded-full border-2 border-[#58a6ff] shadow-[0_0_20px_rgba(88,166,255,0.35)]"
          />
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-[#e6edf3] sm:text-3xl">Kiran Mondal</h1>
          <p className="mb-7 text-sm text-[#8b949e] sm:text-base">Full-Stack Developer &amp; Cyber Security Enthusiast</p>
          <a 
            href="https://github.com/Kiran-mondal" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex h-11 items-center rounded-lg border border-[#30363d] bg-[#21262d] px-6 text-sm font-medium text-[#c9d1d9] transition-colors duration-300 hover:border-[#58a6ff] hover:text-white md:h-10"
          >
            View Full GitHub Profile
          </a>
        </header>

        {/* Section Title */}
        <div className="mb-10">
          <h2 className="m-0 text-xl font-semibold tracking-wide text-white sm:text-2xl">My Other Live Projects</h2>
          <div className="relative mx-auto mt-4 h-[2px] w-44 bg-[#30363d]">
             <div className="absolute left-1/4 top-0 h-full w-1/2 bg-[#58a6ff] shadow-[0_0_10px_#58a6ff]"></div>
          </div>
        </div>

        {/* Project Cards Grid */}
        <div className="grid grid-cols-1 gap-5 text-left sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visibleProjects.map((p) => (
            <article key={p.id} className="group flex flex-col rounded-xl border border-[#30363d] bg-[#161b22]/80 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#58a6ff] hover:shadow-[0_8px_20px_rgba(88,166,255,0.15)]">
              <div className="mb-3 flex items-center gap-3">
                <div className="transition-transform duration-300 group-hover:scale-110">
                  {p.svg}
                </div>
                <h3 className="m-0 text-lg font-semibold text-[#58a6ff] transition-colors duration-300 group-hover:text-white">{p.title}</h3>
              </div>
              <p className="mb-6 flex-1 text-sm leading-relaxed text-[#8b949e]">{p.desc}</p>
              <div className="mt-auto flex gap-3">
                <a href={p.live} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center rounded-lg bg-[#238636] px-4 text-sm font-medium text-white transition-all duration-300 hover:bg-[#2ea043] hover:shadow-[0_0_10px_rgba(35,134,54,0.5)] md:h-10">
                  Live App
                </a>
                <a href={p.code} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center rounded-lg border border-[#30363d] bg-[#21262d] px-4 text-sm text-[#c9d1d9] transition-all duration-300 hover:border-[#8b949e] hover:text-white md:h-10">
                  Source Code
                </a>
              </div>
            </article>
          ))}
        </div>
        
      </div>
    </div>
  );
            }
            
