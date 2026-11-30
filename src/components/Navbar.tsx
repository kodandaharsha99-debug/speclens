import Link from "next/link";
import { Smartphone, Scale, Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 font-bold text-white shadow-sm">
            SL
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Spec<span className="text-orange-600">Lens</span>
            </span>
            <span className="ml-2 hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 sm:inline-block">
              India
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Smartphone className="h-4 w-4 text-orange-600" />
            <span>Phone Finder</span>
          </Link>
          <Link
            href="/compare?phones=oneplus-13,iqoo-13"
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Scale className="h-4 w-4 text-orange-600" />
            <span>Compare</span>
          </Link>
          <Link
            href="/admin/ingest"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
          >
            <Sparkles className="h-4 w-4 text-orange-600" />
            <span className="hidden sm:inline">AI Spec Importer</span>
            <span className="sm:hidden">AI Import</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
