import { createServer } from "node:http";
import sirv from "sirv";
import { dist } from "./paths";

export function serve(port: number) {
  const host = "127.0.0.1";
  const server = createServer(sirv(dist, { dev: true }));
  server.listen(port, host, () => console.log(`http://${host}:${port}/`));
  return server;
}
