import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // cada foto enviada ganha um endereço novo, então a versão reduzida pode ficar guardada 31 dias
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  async headers() {
    // O service worker nunca pode ficar preso em cache antigo
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }];
  },
};

export default nextConfig;
