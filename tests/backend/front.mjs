// Caddy's part, for these tests: one address, on which /api goes to the backend
// and every page to this app, each told the browser's address.
import { createServer, request } from "node:http";

const { PORT, WEB_URL, API_INTERNAL_URL } = process.env;

createServer((from, to) => {
  const host = from.url.startsWith("/api/") ? API_INTERNAL_URL : WEB_URL;
  const passed = request(
    new URL(from.url, host),
    {
      method: from.method,
      headers: { ...from.headers, "x-forwarded-for": from.socket.remoteAddress },
    },
    (answer) => {
      to.writeHead(answer.statusCode, answer.headers);
      answer.pipe(to);
    },
  );
  passed.on("error", () => to.writeHead(502).end());
  from.pipe(passed);
}).listen(Number(PORT), "127.0.0.1");
