import Image from "next/image";
import Link from "next/link";
import { brand } from "@/lib/brand";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/escudo.png" alt="" width={44} height={44} preload />
          <span className="text-lg font-black uppercase tracking-tight">{brand.shortName}</span>
        </Link>
        <span className="ml-auto text-xs font-semibold text-muted">Planaltina-DF</span>
      </div>
      <div aria-hidden className="h-0.5 bg-primary" />
    </header>
  );
}
