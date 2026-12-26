// Caddy's part, for these tests: one address, on which /api and the live socket
// go to the backend, the pages that have moved to this app, and every other to
// the Go app, each told the browser's address. A test says who it is with
// X-Test-Address, to be someone with an address of their own.
import { createServer, request } from "node:http";

import { isHere } from "../../lib/here.ts";

const { PORT, WEB_URL, API_INTERNAL_URL } = process.env;

const ours = (path) => isHere(path) || /^\/(_next\/|icon\.svg)/.test(path);

function pass(from) {
  const host = ours(from.url) ? WEB_URL : API_INTERNAL_URL;
  const address = from.headers["x-test-address"] ?? from.socket.remoteAddress;
  return request(new URL(from.url, host), {
    method: from.method,
    headers: { ...from.headers, "x-forwarded-for": address },
  });
}

const server = createServer((from, to) => {
  const passed = pass(from);
  passed.on("response", (answer) => {
    to.writeHead(answer.statusCode, answer.headers);
    answer.pipe(to);
  });
  passed.on("error", () => to.writeHead(502).end());
  from.pipe(passed);
});

server.on("upgrade", (from, socket) => {
  const passed = pass(from);
  const answer = ({ statusCode, statusMessage, rawHeaders }) => {
    const lines = [`HTTP/1.1 ${statusCode} ${statusMessage}`];
    for (let i = 0; i < rawHeaders.length; i += 2)
      lines.push(`${rawHeaders[i]}: ${rawHeaders[i + 1]}`);
    socket.write(`${lines.join("\r\n")}\r\n\r\n`);
  };
  passed.on("upgrade", (message, backend, head) => {
    answer(message);
    socket.write(head);
    backend.pipe(socket).pipe(backend);
    backend.on("error", () => socket.destroy());
  });
  passed.on("response", (message) => {
    answer(message);
    message.pipe(socket);
  });
  passed.on("error", () => socket.destroy());
  socket.on("error", () => passed.destroy());
  passed.end();
});

server.listen(Number(PORT), "127.0.0.1");
