// Cloudflare account ID
const ACCOUNT_ID = "e3aa68d9abf7f483219dd3f7c6dfc64b";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (env.STATS_KEY && url.searchParams.get("key") !== env.STATS_KEY) {
    return new Response("Forbidden", { status: 403 });
  }

  const days = Math.min(Number(url.searchParams.get("days")) || 7, 90);

  const sql = `
    SELECT blob1 AS event, blob2 AS host, count() AS n, sum(double1) AS seconds
    FROM audio_events
    WHERE timestamp > NOW() - INTERVAL '${days}' DAY
    GROUP BY event, host
    ORDER BY n DESC`;

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/analytics_engine/sql`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}` },
      body: sql,
    }
  );

  if (!res.ok) {
    return new Response(await res.text(), { status: 502 });
  }

  const rows = (await res.json()).data || [];
  const out = rows.map((r) => ({
    event: r.event,
    host: r.host,
    count: Number(r.n),
    minutes: Math.round(Number(r.seconds) / 60),
  }));

  return Response.json(out, { headers: { "cache-control": "no-store" } });
}
