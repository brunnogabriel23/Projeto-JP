"use client";

import Image from "next/image";
import { useState } from "react";

/** Fotos do Supabase e arquivos do próprio site podem ser reduzidos; o resto vem de qualquer lugar e abre como está. */
const canShrink = (src: string) =>
  !/\.(svg|gif)(\?|$)/i.test(src) && (/^\/(?!\/)/.test(src) || /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(src));

type Props = {
  src: string;
  alt: string;
  /** largura em que a foto aparece na tela, em px */
  width: number;
  height?: number;
  /** para fotos que acompanham a tela: "page" = largura toda da página (no máximo 36rem, menos as margens) */
  sizes?: string;
  className?: string;
  style?: React.CSSProperties;
  eager?: boolean;
};

/** Baixa a foto já no tamanho em que ela aparece; se a versão reduzida falhar, usa a original. */
export function Photo({ src, alt, width, height = width, sizes, className, style, eager = false }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <Image src={src} alt={alt} width={width} height={height} sizes={sizes === "page" ? "(max-width: 36rem) calc(100vw - 2rem), 34rem" : sizes} className={className} style={style} loading={eager ? "eager" : "lazy"} unoptimized={failed === src || !canShrink(src)} onError={() => setFailed(src)} />
  );
}
