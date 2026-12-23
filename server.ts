// Local preview server. Defaults to localhost; set HOST to your Tailscale IP (or 0.0.0.0) to reach it from other devices.
const hostname = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 4899);
const FILES = new Set(["index.html", "core.js", "cast.js", "game.js"]);

const server = Bun.serve({
  hostname,
  port,
  fetch(req) {
    const name = new URL(req.url).pathname.slice(1) || "index.html";
    if (!FILES.has(name)) return new Response("Nothing for sale here.", { status: 404 });
    return new Response(Bun.file(`${import.meta.dir}/public/${name}`), { headers: { "Cache-Control": "no-store" } });
  },
});

console.log(`Boo Bucks is open at http://${server.hostname}:${server.port}`);
