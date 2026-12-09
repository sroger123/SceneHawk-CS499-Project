import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import SiteNav from "@/components/SiteNav";
import { containerClass } from "@/components/ui";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
  variable: "--font-fraunces",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
});

// Explicit override first, then Vercel's production domain, then local dev.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3001");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SceneHawk",
    template: "%s · SceneHawk",
  },
  description:
    "Describe the film you want to feel. SceneHawk recommends films by how they made real viewers feel, read from their reviews by a model we trained, with the evidence shown.",
  openGraph: {
    title: "SceneHawk",
    description:
      "Film discovery by feeling: 2,871 films profiled from 36,680 viewer reviews.",
    images: ["/scenehawk.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0e0e0c",
  colorScheme: "dark",
};

// No accounts: SceneHawk only searches a public film corpus, so there is
// nothing user-specific to protect. Don't add a sign-in button back.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${mono.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-fg px-4 py-2.5 text-sm font-medium text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Skip to content
        </a>
        <SiteNav />

        <main id="main" tabIndex={-1} className="w-full flex-1">
          {children}
        </main>

        <footer className="mt-auto border-t border-line bg-surface/40">
  <div className={`${containerClass} py-12`}>
    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
      {/* Project identity */}
      <div className="max-w-sm">
        <Link
          href="/"
          className="font-display text-2xl tracking-tight transition-colors hover:text-accent"
        >
          SceneHawk<span className="text-accent">.</span>
        </Link>

        <p className="mt-4 text-sm leading-relaxed text-fg-muted">
          Find films by how they feel, not just what they are about.
          A research project exploring a more human approach to film discovery.
        </p>

        <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
          Hunter College · CSCI 49900
        </p>
      </div>

      {/* Explore */}
      <div>
        <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">
          Explore
        </h2>

        <nav aria-label="Explore links" className="mt-4 flex flex-col gap-3">
          <Link href="/search" className="text-sm text-fg-muted transition-colors hover:text-accent">
            Search films
          </Link>
          <Link href="/catalog" className="text-sm text-fg-muted transition-colors hover:text-accent">
            Film catalog
          </Link>
          <Link href="/collections" className="text-sm text-fg-muted transition-colors hover:text-accent">
            Collections
          </Link>
        </nav>
      </div>

      {/* Project */}
      <div>
        <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">
          Project
        </h2>

        <nav aria-label="Project links" className="mt-4 flex flex-col gap-3">
          <Link href="/about" className="text-sm text-fg-muted transition-colors hover:text-accent">
            About SceneHawk
          </Link>
          <a
            href="https://github.com/sroger123/SceneHawk-CS499-Project"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-fg-muted transition-colors hover:text-accent"
          >
            Source code ↗
          </a>
        </nav>
      </div>

      {/* Information */}
      <div>
        <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">
          Information
        </h2>

        <nav aria-label="Legal and information links" className="mt-4 flex flex-col gap-3">
          <Link href="/privacy" className="text-sm text-fg-muted transition-colors hover:text-accent">
            Privacy policy
          </Link>
          <Link href="/terms" className="text-sm text-fg-muted transition-colors hover:text-accent">
            Terms of use
          </Link>
        </nav>
      </div>
    </div>

    <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-fg-faint">
        © 2026 SceneHawk. Project materials remain subject to their
        respective owners and licenses.
      </p>

      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-faint">
        Independent academic research prototype
      </p>
    </div>
  </div>
</footer>
      </body>
    </html>
  );
}
