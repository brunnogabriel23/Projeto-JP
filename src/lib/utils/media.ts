function parse(url: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export function youtubeEmbed(url: string | null) {
  const u = parse(url);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com") id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:live|embed|shorts)\/([^/]+)/)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export function instagramLink(url: string | null) {
  const u = parse(url);
  return u && u.hostname.replace(/^www\./, "") === "instagram.com" ? u.href : null;
}
