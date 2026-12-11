// GET /api/config: gives the page the public Meta Pixel ID (empty = no pixel).
export const onRequestGet = ({ env }) =>
  new Response(JSON.stringify({ pixelId: env.META_PIXEL_ID || "" }), {
    headers: { "content-type": "application/json", "cache-control": "public, max-age=300" },
  });
