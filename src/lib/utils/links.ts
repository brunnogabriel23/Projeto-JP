type Place = { name: string; address: string | null; latitude: number | null; longitude: number | null; maps_url: string | null };

const query = (p: Place) => encodeURIComponent([p.name, p.address].filter(Boolean).join(", "));
const hasCoords = (p: Place) => p.latitude !== null && p.longitude !== null;

export function mapsUrl(p: Place) {
  if (p.maps_url) return p.maps_url;
  const dest = hasCoords(p) ? `${p.latitude},${p.longitude}` : query(p);
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export function wazeUrl(p: Place) {
  return hasCoords(p)
    ? `https://waze.com/ul?ll=${p.latitude},${p.longitude}&navigate=yes`
    : `https://waze.com/ul?q=${query(p)}&navigate=yes`;
}

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
