import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };

createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/") {
    response.writeHead(302, { Location: "/Turbo-Search/" }).end();
    return;
  }
  if (!url.pathname.startsWith("/Turbo-Search/")) {
    response.writeHead(404).end("Not found");
    return;
  }
  const path = resolve(root, url.pathname.slice("/Turbo-Search/".length) || "index.html");
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const body = await readFile(path);
    response.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }).end(body);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EISDIR") {
      response.writeHead(404).end("Not found");
    } else {
      console.error("Could not serve file:", error);
      response.writeHead(500).end("Could not read file");
    }
  }
}).listen(4173, "127.0.0.1", () => {
  console.log("Turbo-Search preview: http://127.0.0.1:4173/Turbo-Search/");
});
