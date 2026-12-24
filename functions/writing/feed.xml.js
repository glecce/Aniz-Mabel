// Serve the public feed on the portfolio's origin. The static copy also works in local previews.
export async function onRequestGet(context) {
  try {
    const feed = await fetch('https://meucpfporextenso.substack.com/feed', {
      signal: AbortSignal.timeout(4500),
      cf: { cacheEverything: true, cacheTtl: 900 },
    });
    if (!feed.ok) return context.next();
    const xml = await feed.text();
    if (!xml.includes('<item>') || !xml.includes('</rss>')) return context.next();
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cache-Control': 'public, max-age=900',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return context.next();
  }
}
