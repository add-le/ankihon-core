// Serves the static export (out/) like GitHub Pages does: under the base
// path, with `/main/learn` answered by `main/learn.html`.
import { stat } from "node:fs/promises";
import path from "node:path";
import { basePath } from "../app/base-path.mjs";

const root = path.resolve(import.meta.dir, "../out");
const port = Number(process.env.PORT ?? 3000);
// All interfaces, so a phone on the same network can open it.
const hostname = process.env.HOST ?? "0.0.0.0";

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function find(pathname: string): Promise<string | null> {
  const relative = pathname.replace(/^\/+/, "");
  const candidates = relative
    ? [relative, `${relative}.html`, path.join(relative, "index.html")]
    : ["index.html"];

  for (const candidate of candidates) {
    const file = path.resolve(root, candidate);
    if (!file.startsWith(root + path.sep)) return null;
    if (await isFile(file)) return file;
  }
  return null;
}

if (!(await isFile(path.join(root, "index.html")))) {
  console.error("No build found in out/: run `bun run build` first.");
  process.exit(1);
}

const server = Bun.serve({
  port,
  hostname,
  async fetch(request) {
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad request", { status: 400 });
    }

    if (basePath && pathname === "/") {
      return Response.redirect(`${basePath}/`, 302);
    }
    if (pathname === basePath || pathname.startsWith(`${basePath}/`)) {
      const file = await find(pathname.slice(basePath.length));
      if (file) return new Response(Bun.file(file));
    }
    return new Response(Bun.file(path.join(root, "404.html")), {
      status: 404,
    });
  },
});

console.log(`Ankihon: http://localhost:${server.port}${basePath}/`);
