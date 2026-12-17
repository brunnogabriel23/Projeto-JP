import { Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/lib/brand";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg pt-[env(safe-area-inset-top)] [background:linear-gradient(#000_env(safe-area-inset-top),var(--color-bg)_0)]">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/escudo.png" alt="" width={44} height={44} preload />
          <span className="text-lg font-black uppercase tracking-tight">{brand.shortName}</span>
        </Link>
        <Link href="/configuracoes" aria-label="Configurações" className="-mr-2 ml-auto flex size-11 items-center justify-center rounded-full text-muted">
          <Settings aria-hidden className="size-6" />
        </Link>
      </div>
    </header>
  );
}
