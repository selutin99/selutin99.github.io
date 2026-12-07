import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import sirv from "sirv";
import { dist } from "./paths";

export function serve(port: number, directory = dist) {
  const host = "127.0.0.1";
  const server = createServer(
    sirv(directory, {
      dev: true,
      async onNoMatch(req, res) {
        try {
          const html = await readFile(join(directory, "404.html"));
          res.writeHead(404, {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Length": html.length,
          });
          res.end(req.method === "HEAD" ? undefined : html);
        } catch {
          res.writeHead(404);
          res.end();
        }
      },
    }),
  );
  server.listen(port, host, () =>
    console.log(`http://${host}:${(server.address() as AddressInfo).port}/`),
  );
  return server;
}
