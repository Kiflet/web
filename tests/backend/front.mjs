// Caddy's part, for these tests: one address, on which /api goes to the backend
// and every page to this app, each told the browser's address. The pages this app
// doesn't have yet are the backend's, as while they move here. A test says who it
// is with X-Test-Address, to be someone with an address of their own.
import { createServer, request } from "node:http";

const { PORT, WEB_URL, API_INTERNAL_URL } = process.env;

const HERE =
  /^\/($|\?|_next\/|icon\.svg|(track|c|login|signup|forgot|reset|verify-email)(\/|\?|$))/;

createServer((from, to) => {
  const host = HERE.test(from.url) ? WEB_URL : API_INTERNAL_URL;
  const address = from.headers["x-test-address"] ?? from.socket.remoteAddress;
  const passed = request(
    new URL(from.url, host),
    {
      method: from.method,
      headers: { ...from.headers, "x-forwarded-for": address },
    },
    (answer) => {
      to.writeHead(answer.statusCode, answer.headers);
      answer.pipe(to);
    },
  );
  passed.on("error", () => to.writeHead(502).end());
  from.pipe(passed);
}).listen(Number(PORT), "127.0.0.1");
