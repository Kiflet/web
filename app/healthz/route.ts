// The container's health check: the server answers. It doesn't ask the
// backend, whose own check that is.
export const dynamic = "force-static";

export function GET() {
  return new Response("ok\n", { headers: { "Content-Type": "text/plain" } });
}
