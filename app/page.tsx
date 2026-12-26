import Image from "next/image";
import { ArrowDown, ArrowUpRight, Code2, Download, ExternalLink, GraduationCap, Mail, Wrench } from "lucide-react";
import { AboutStory, BlockBannerBuild, Counter, MobileNav, ProfilePhoto, Reveal, SkillsFilter } from "@/components/motion-ui";
import { BeyondTerminal } from "@/components/beyond/BeyondTerminal";
import { Testimonials } from "@/components/testimonials/Testimonials";
import { ShaderBackdrop } from "@/components/art/ShaderBackdrop";
import { EngineReadout, ExperienceTimeline, PointerFx, ScrollProgress } from "@/components/art/fx";
import { OnCallPager3D } from "@/components/OnCallPager/OnCallPager3D";
import { SiteFooter } from "@/components/SiteFooter";
import { SectionHeading } from "@/components/section-heading";
import { TickerBoard } from "@/components/ticker-board";
import { PortfolioGate } from "@/components/PortfolioLock";
import { credentials, profile, projects } from "@/data/portfolio";
import { withBasePath } from "@/lib/deployment";

const nav = [{ href: "#about", label: "About" }, { href: "#experience", label: "Experience" }, { href: "#projects", label: "Projects" }, { href: "#skills", label: "Skills" }, { href: "#credentials", label: "Credentials" }, { href: "#engine", label: "Engine" }, { href: "#contact", label: "Contact" }, { href: "/play/", label: "Play" }] as const;

const stack = [
  { name: "WebGL2 + GLSL", role: "Hand-written fragment shader: domain-warped fractal noise drawn as contour lines that bend around your cursor and drift as you scroll." },
  { name: "Three.js", role: "The hero pager is a real-time 3D model built in code: beveled chassis, a canvas-driven LCD that lights the bezel, raycast buttons, and a simulated 2 AM page." },
  { name: "Web Audio API", role: "Pager beeps and the soft \"piyo-piyo\" all-clear chirp are synthesized live; no audio files." },
  { name: "Motion", role: "Spring physics and scroll-linked animation: the timeline spine, reveals and progress bar." },
  { name: "Next.js 16 + React 19", role: "App Router with a fully static export, so every page ships pre-rendered." },
  { name: "TypeScript + Tailwind CSS", role: "Typed end to end, with CSS scroll-driven animations where the browser supports them." },
  { name: "GitHub Actions", role: "Every push to main builds and deploys the site to GitHub Pages." },
] as const;

function Header() { return <header className="site-header"><a className="brand" href="#top" aria-label="Karthick S, home"><b>KS</b><span>PORTFOLIO</span></a><nav className="desktop-nav" aria-label="Primary navigation">{nav.map(item => <a key={item.href} href={item.href.startsWith("/") ? withBasePath(item.href) : item.href}>{item.label}</a>)}</nav><MobileNav items={nav} /></header>; }

export default function Home() {
  return <PortfolioGate><ShaderBackdrop /><ScrollProgress /><PointerFx /><a className="skip-link" href="#main">Skip to content</a><Header /><main id="main">
    <section className="hero" id="top"><div className="hero-media"><div className="grid-plane" /><OnCallPager3D /></div><div className="hero-copy"><p className="hero-kicker">RELIABILITY / SUPPORT / AUTOMATION</p><h1 className="hero-heading">Karthick <em>S</em></h1><p className="hero-name">APPLICATION SUPPORT &amp; SITE RELIABILITY ENGINEER</p><p className="lede">Keeping customer-facing applications and Linux systems healthy in production, from the first alarm to the root cause.</p><div className="hero-actions"><a className="button primary" href="#projects">Explore my work <ArrowDown /></a><a className="button" href={withBasePath("/documents/Karthick_Resume.pdf")} download><Download /> Download résumé</a></div><div className="stats" aria-label="Professional statistics"><div><Counter value={4} suffix="+" /><small>YEARS EXPERIENCE</small></div><div><Counter value={900} suffix="+" /><small>ALERTS &amp; TICKETS RESOLVED</small></div><div><Counter value={4} /><small>AWS REGIONS ON CALL</small></div></div></div></section><TickerBoard />

    <section id="about" className="section"><SectionHeading eyebrow="01 / ABOUT" title="About" /><div className="about-grid"><Reveal className="profile-module"><div className="photo-frame"><ProfilePhoto /></div><div className="pathway" aria-label="Career progression"><span>Mechanical</span><i /><span>Linux</span><i /><span>Cloud</span><i /><span>Reliability</span></div></Reveal><Reveal className="about-copy"><p className="large-copy">An application support and reliability engineer with 4+ years keeping production applications and Linux systems healthy.</p><p>My journey began with mechanical engineering, where I developed an interest in how complex systems are planned, operated and improved. That perspective led me to Tata Consultancy Services, first administering Red Hat and CentOS servers, then supporting applications, CI/CD pipelines and data jobs.</p><p>At Amazon, I’m a first-line responder on a 24x7 on-call rotation for customer-facing services running in four AWS regions. I debug across the stack in Linux, Java, Python, Bash and SQL, and build AI-assisted tooling that removes repeat investigation work.</p><AboutStory /></Reveal></div></section>

    <section id="experience" className="section alt"><SectionHeading eyebrow="02 / EXPERIENCE" title="Experience" /><ExperienceTimeline /></section>

    <section id="projects" className="section"><SectionHeading eyebrow="03 / BUILDS" title="Projects" /><div className="project-grid">{projects.map(project => <Reveal key={project.name}><article className="project-card"><div className="project-image"><Image src={withBasePath(project.image)} fill sizes="(max-width: 900px) 100vw, 50vw" alt={`${project.name} preview`} /></div><div className="project-body"><div className="project-meta"><span>{project.status}</span><span>PUBLIC BUILD</span></div><h3>{project.name}</h3><p>{project.description}</p><dl><div><dt>Problem</dt><dd>{project.problem}</dd></div><div><dt>Contribution</dt><dd>{project.contribution}</dd></div></dl><div className="tags">{project.tech.map(tag => <span key={tag}>{tag}</span>)}</div><a href={project.link} target="_blank" rel="noreferrer" className="project-link">{project.action}<ArrowUpRight /><span className="sr-only"> (opens in a new tab)</span></a></div></article></Reveal>)}</div><Reveal><article className="classified"><div><span className="classification">CLASSIFIED BUILD / MODULE 03</span><h3>BlockBanner</h3><p>A private build currently under construction. More will be revealed when the final block is in place.</p><span className="status"><i /> IN PROGRESS</span></div><div className="new-project-image"><Image src={withBasePath("/projects/new.jpg")} fill sizes="(max-width: 900px) 100vw, 50vw" alt="Abstract illustration of a work in progress" /><BlockBannerBuild /></div></article></Reveal></section>

    <section id="skills" className="section alt"><SectionHeading eyebrow="04 / TOOLBOX" title="Skills" /><SkillsFilter /></section>
    <section id="credentials" className="section"><SectionHeading eyebrow="05 / VALIDATION" title="Credentials" /><div className="credential-groups">{["Certification", "Education"].map(group => <div key={group}><h3>{group === "Certification" ? "Certifications" : "Education"}</h3><div className="credential-grid">{credentials.filter(c => c.type === group).map(c => <Reveal key={c.name}><article className="credential-card">{group === "Certification" ? <Wrench aria-hidden /> : <GraduationCap aria-hidden />}<span>{c.date}</span><h4>{c.name}</h4><p>{c.issuer}</p>{(c.credentialId || c.url) && <div className="credential-meta">{c.credentialId && <small>Credential ID <b>{c.credentialId}</b></small>}{c.url && <a href={c.url} target="_blank" rel="noopener noreferrer">View credential <ArrowUpRight aria-hidden /><span className="sr-only"> for {c.name} (opens in a new tab)</span></a>}</div>}</article></Reveal>)}</div></div>)}</div></section>
    <Testimonials />
    <BeyondTerminal />
    <section id="engine" className="section alt"><SectionHeading eyebrow="07 / ENGINE" title="Under the hood" /><div className="engine"><Reveal><p className="engine-lede">Nothing here is a template or a video loop. The backdrop behind this page is generative art, computed per pixel, every frame, on your graphics card.</p><EngineReadout /></Reveal><Reveal><ul className="engine-stack">{stack.map(item => <li key={item.name}><b>{item.name}</b><span>{item.role}</span></li>)}</ul></Reveal></div></section>
    <section id="contact" className="section contact"><SectionHeading eyebrow="08 / CONTACT" title="Let’s build something reliable." /><div className="contact-panel"><p>If you need someone who keeps production dependable, from alarms and on-call to root cause and automation, I’d be glad to connect.</p><div className="contact-actions"><a className="button primary" href={`mailto:${profile.email}`}><Mail /> Email Karthick</a><a className="button" href={profile.linkedin} target="_blank" rel="noreferrer"><ExternalLink /> LinkedIn</a><a className="button" href={profile.github} target="_blank" rel="noreferrer"><Code2 /> GitHub</a><a className="button" href={withBasePath("/documents/Karthick_Resume.pdf")} download><Download /> Résumé</a></div><small>{profile.email}</small></div></section>
  </main><SiteFooter home /></PortfolioGate>;
}
