import { context, SpanStatusCode, trace } from "@opentelemetry/api";
import { InMemorySpanExporter, type ReadableSpan } from "@opentelemetry/sdk-trace";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

import { traced } from "./call";
import { startTracing } from "./setup";

const kept = new InMemorySpanExporter();
const provider = startTracing("http://collector:4318", kept);
afterAll(() => provider.shutdown());
beforeEach(() => kept.reset());

async function spans(): Promise<ReadableSpan[]> {
  await provider.forceFlush();
  return kept.getFinishedSpans();
}

// As Next.js makes them (node_modules/next/dist/server/base-server.js).
const next = trace.getTracer("next.js", "0.0.1");
const SECRET = "s3cret-t0ken";
const asked = (path: string) => ({
  attributes: {
    "http.method": "GET",
    "http.target": path,
    "next.span_name": `GET ${path}`,
    "next.span_type": "BaseServer.handleRequest",
  },
});

it("says a request's route and not its address", async () => {
  const span = next.startSpan("GET", asked(`/reset/${SECRET}?phone=0911223344`));
  const render = next.startSpan(
    `render route (app) /reset/${SECRET}`,
    {
      attributes: {
        "next.span_type": "AppRender.getBodyResult",
        "next.route": "/reset/[token]",
      },
    },
    trace.setSpan(context.active(), span),
  );
  render.recordException(new Error(`no company for ${SECRET}`));
  render.setStatus({ code: SpanStatusCode.ERROR, message: `no company for ${SECRET}` });
  render.end();
  span.setAttributes({ "http.status_code": 500, "next.route": "/reset/[token]" });
  span.end();

  const [first, second] = await spans();
  expect(first).toMatchObject({
    name: "render",
    status: { code: SpanStatusCode.ERROR },
    events: [],
  });
  expect(second).toMatchObject({
    name: "GET /reset/[token]",
    attributes: {
      "http.request.method": "GET",
      "http.response.status_code": 500,
      "http.route": "/reset/[token]",
    },
  });
  expect(first!.parentSpanContext?.spanId).toBe(second!.spanContext().spanId);
  for (const span of [first!, second!]) {
    const all = JSON.stringify([
      span.name,
      span.attributes,
      span.status,
      span.events,
      span.links,
    ]);
    expect(all).not.toContain(SECRET);
    expect(all).not.toContain("0911223344");
  }
});

it("doesn't name what it doesn't know", async () => {
  const span = next.startSpan("GET", asked(`/nowhere/${SECRET}`));
  const within = trace.setSpan(context.active(), span);
  next
    .startSpan(`fetch GET http://backend:8080/api/v1/track/${SECRET}`, {}, within)
    .end();
  for (const type of [`x/${SECRET}`, "AppRender.fetch"])
    next.startSpan(SECRET, { attributes: { "next.span_type": type } }, within).end();
  span.end();
  expect((await spans()).map((span) => span.name)).toEqual([
    "other",
    "other",
    "AppRender.fetch",
    "GET to the proxy",
  ]);
});

it("leaves out what is asked for all the time, and what nobody asked for", async () => {
  next
    .startSpan("load", {
      attributes: { "next.span_type": "LoadComponents.loadRouteModule" },
    })
    .end();
  for (const path of ["/healthz", "/_next/static/chunks/a.js", "/icon.svg?v=1"]) {
    const span = next.startSpan("GET", asked(path));
    next.startSpan("render", {}, trace.setSpan(context.active(), span)).end();
    span.end();
  }
  next.startSpan("GET", asked("/healthzone")).end();
  expect(await spans()).toHaveLength(1);
});

it("takes the API along into the request's trace", async () => {
  const request = new Request("http://backend:8080/api/v1/me", {
    headers: { traceparent: "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" },
  });
  const page = next.startSpan("GET", asked("/app"));
  await context.with(trace.setSpan(context.active(), page), () =>
    traced(request, async () => new Response(null, { status: 502 })),
  );
  page.end();
  const [call] = await spans();
  const { traceId, spanId } = call!.spanContext();
  expect(call).toMatchObject({
    name: "call the API",
    attributes: { "http.response.status_code": 502 },
    status: { code: SpanStatusCode.ERROR },
  });
  expect(traceId).toBe(page.spanContext().traceId);
  expect(request.headers.get("traceparent")).toBe(`00-${traceId}-${spanId}-01`);
});

it("passes on that a call failed", async () => {
  const failed = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
  const page = trace.setSpan(context.active(), next.startSpan("GET", asked("/app")));
  await context.with(page, () =>
    expect(traced(new Request("http://backend/"), failed)).rejects.toThrow(
      "fetch failed",
    ),
  );
  expect((await spans())[0]!.status).toEqual({ code: SpanStatusCode.ERROR });
});
