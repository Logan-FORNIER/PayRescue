import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cobalt text-white">
            <ShieldCheck className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="text-base font-semibold tracking-tight">PayRescue</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-muted md:flex">
          <a href="#strategie" className="transition-colors hover:text-ink">
            Comment ça marche
          </a>
          <a href="#tarifs" className="transition-colors hover:text-ink">
            Tarifs fixes
          </a>
          <Link href="/dashboard" className="transition-colors hover:text-ink">
            Démo Dashboard
          </Link>
          <Link href="/update-card/demo" className="transition-colors hover:text-ink">
            Démo Page 1-Clic
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="hidden rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30 sm:inline-flex"
          >
            Voir la démo
          </Link>
          <Link
            href="/#beta"
            className="inline-flex items-center rounded-lg bg-cobalt px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
          >
            Rejoindre la bêta
          </Link>
        </div>
      </div>
    </header>
  );
}
