import http from "node:http";
import fs from "node:fs";
import { resolve, extname } from "node:path";
export function serve(dir, port) {
  const root = resolve(dir);
  return http
    .createServer((req, res) => {
      const path = new URL(req.url, "http://localhost").pathname;
      const file = resolve(
        root,
        "." + path + (path.endsWith("/") ? "index.html" : ""),
      );
      if (
        !file.startsWith(root + "/") ||
        !fs.existsSync(file) ||
        !fs.statSync(file).isFile()
      ) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".svg": "image/svg+xml",
          ".css": "text/css",
          ".woff2": "font/woff2",
          ".png": "image/png",
          ".js": "text/javascript",
          ".xml": "application/xml",
        }[extname(file)] || "application/octet-stream",
      );
      fs.createReadStream(file).pipe(res);
    })
    .listen(port, "127.0.0.1");
}
if (process.argv[1]?.endsWith("/server.mjs")) serve("dist", 4135);
