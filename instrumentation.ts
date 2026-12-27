// Runs once, before the server answers anything.
export async function register() {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
  if (process.env.NEXT_RUNTIME !== "nodejs" || !endpoint) return;
  const { startTracing } = await import("./lib/tracing/setup");
  startTracing(endpoint);
}
