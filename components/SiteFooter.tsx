import Link from "next/link";
import { ArrowUp, ArrowUpRight, Download, Mail } from "lucide-react";
import { profile } from "@/data/portfolio";
import { withBasePath } from "@/lib/deployment";

type Item = { label: string; href: string; external?: boolean; download?: boolean };

const GitHubIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg>;
const LinkedInIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></svg>;
const DribbbleIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm-6.9 4.1c3.2 2.4 7.2 7.3 8.9 16.4M2 11c5.5.3 12.2-1.2 16.5-5.7M8.5 2.3c3.1 4.4 5.7 10.2 7.6 18.5M22.3 12.9c-4-1.2-8.6-.8-13 2.3-2 1.4-3.7 3.4-4.8 5.4" /></svg>;

/**
 * Site footer: link columns over a nocturnal Japan–India panorama that
 * fades into the page. Pass `home` on the home page so section links stay
 * in-page; elsewhere they point back to the home page.
 */
export function SiteFooter({ home = false }: { home?: boolean }) {
  const at = (hash: string) => (home ? hash : `/${hash}`);
  const columns: { title: string; items: Item[] }[] = [
    { title: "Work", items: [
      { label: "Experience", href: at("#experience") },
      { label: "Projects", href: at("#projects") },
      { label: "Skills", href: at("#skills") },
      { label: "Credentials", href: at("#credentials") },
    ] },
    { title: "About", items: [
      { label: "Profile", href: at("#about") },
      { label: "Full bio", href: "/about/" },
      { label: "Testimonials", href: at("#testimonials") },
      { label: "Beyond the terminal", href: "/about/#beyond" },
      { label: "Under the hood", href: at("#engine") },
      { label: "Play the puzzle", href: "/play/" },
    ] },
    { title: "Connect", items: [
      { label: "Email", href: `mailto:${profile.email}`, external: true },
      { label: "LinkedIn", href: profile.linkedin, external: true },
      { label: "GitHub", href: profile.github, external: true },
      { label: "Résumé (PDF)", href: withBasePath("/documents/Karthick_Resume.pdf"), download: true },
    ] },
  ];
  const socials = [
    { label: "GitHub", href: profile.github, icon: <GitHubIcon /> },
    { label: "LinkedIn", href: profile.linkedin, icon: <LinkedInIcon /> },
    { label: "Dribbble", href: profile.dribbble, icon: <DribbbleIcon /> },
    { label: "Email", href: `mailto:${profile.email}`, icon: <Mail aria-hidden="true" /> },
  ];

  return (
    <footer className="site-footer">
      <div className="sf-top">
        <div className="sf-brand">
          <Link href={home ? "#top" : "/"} className="sf-name">Karthick S</Link>
          <p className="sf-role">Application Support &amp; Site Reliability Engineer</p>
          <p className="sf-bio">Keeping customer-facing applications and Linux systems healthy in production, from the first alarm to the root cause.</p>
          <a className="sf-cta" href={`mailto:${profile.email}`}>Let’s build something reliable <ArrowUpRight aria-hidden="true" /></a>
        </div>
        <nav className="sf-cols" aria-label="Footer">
          {columns.map(col => (
            <div key={col.title} className="sf-col">
              <h2>{col.title}</h2>
              <ul>
                {col.items.map(item => (
                  <li key={item.label}>
                    {item.external || item.download
                      ? <a href={item.href} {...(item.download ? { download: true } : { target: item.href.startsWith("mailto:") ? undefined : "_blank", rel: "noopener noreferrer" })}>
                          {item.label}{item.download ? <Download aria-hidden="true" /> : !item.href.startsWith("mailto:") && <ArrowUpRight aria-hidden="true" />}
                          {!item.download && !item.href.startsWith("mailto:") && <span className="sr-only"> (opens in a new tab)</span>}
                        </a>
                      : <Link href={item.href}>{item.label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="sf-scene" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBasePath("/art/footer-panorama.jpg")} width={1600} height={533} alt="" loading="lazy" decoding="async" />
        <span className="sf-mist" />
        <span className="sf-mist sf-mist-2" />
      </div>

      <div className="sf-base">
        <ul className="sf-social" aria-label="Social profiles">
          {socials.map(s => (
            <li key={s.label}>
              <a href={s.href} aria-label={s.label} {...(s.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{s.icon}</a>
            </li>
          ))}
        </ul>
        <p>© {new Date().getFullYear()} Karthick S · Designed and engineered with WebGL, Three.js and Next.js</p>
        <Link className="sf-top-link" href={home ? "#top" : "#"}>Back to top <ArrowUp aria-hidden="true" /></Link>
      </div>
    </footer>
  );
}
