export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return new Response(null, { status: 400 }); }

  const event = String(d.event || "").slice(0, 16);
  const host  = String(d.host  || "").slice(0, 64);
  const path  = String(d.path  || "").slice(0, 64);
  const seconds = Math.max(0, Math.min(Number(d.seconds) || 0, 21600)); // cap 6 h

  if (!["play", "pause", "listen"].includes(event)) {
    return new Response(null, { status: 204 });
  }

  env.AUDIO_EVENTS.writeDataPoint({
    blobs:   [event, host, path],
    doubles: [seconds],
    indexes: [host]          // sampling key
  });

  return new Response(null, { status: 204 });
}
 Add audio event endpoint
