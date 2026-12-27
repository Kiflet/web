import type { Attributes } from "@opentelemetry/api";
import type { ReadableSpan } from "@opentelemetry/sdk-trace";

// What a span may say when it leaves this server (docs/architecture.md,
// section 14): what kind of work it was, never whose. Next.js puts the address
// that was asked for in its own, and an address has a tracking number, a
// shipment or a link that opens an account in it. So a span is written anew
// from what is known to be safe, and the rest stays here.

// Next.js's kinds of work (next.span_type), in the words of ours.
const KINDS: Record<string, string> = {
  "AppRender.getBodyResult": "render",
  "AppRender.renderToReadableStream": "render to a stream",
  "AppRouteRouteHandlers.runHandler": "answer",
  "Middleware.execute": "proxy",
  "NextNodeServer.clientComponentLoading": "load the browser's modules",
  "NextNodeServer.createComponentTree": "build the page",
  "NextNodeServer.findPageComponents": "find the page",
  "NextNodeServer.getLayoutOrPageModule": "load a module",
  "NextNodeServer.startResponse": "begin the answer",
  "ResolveMetadata.generateMetadata": "metadata",
};

export const OURS = "kiflet";

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

function named(span: ReadableSpan, method?: string, route?: string): string {
  if (span.instrumentationScope.name === OURS) return span.name;
  const type = text(span.attributes["next.span_type"]) ?? "";
  // The request itself: named as the API's are, by its route's pattern. A page
  // is handled twice, and the first time, for proxy.ts, has no route.
  if (type === "BaseServer.handleRequest" || type === "Next.request")
    return `${method ?? "GET"} ${route ?? "to the proxy"}`;
  // Its other kinds are a fixed list too (its server/lib/trace/constants.js).
  return KINDS[type] ?? (/^[A-Za-z]+\.[A-Za-z]+$/.test(type) ? type : "other");
}

export function said(span: ReadableSpan): ReadableSpan {
  const method = text(span.attributes["http.method"]);
  const route =
    text(span.attributes["next.route"]) ?? text(span.attributes["http.route"]);
  const status = Number(span.attributes["http.status_code"]);
  const attributes: Attributes = {};
  if (method) attributes["http.request.method"] = method;
  if (route) attributes["http.route"] = route;
  if (status) attributes["http.response.status_code"] = status;
  return {
    name: named(span, method, route),
    kind: span.kind,
    spanContext: () => span.spanContext(),
    parentSpanContext: span.parentSpanContext,
    startTime: span.startTime,
    endTime: span.endTime,
    duration: span.duration,
    ended: span.ended,
    // That it failed; the words are the error's, and in the log.
    status: { code: span.status.code },
    attributes,
    links: [],
    events: [],
    resource: span.resource,
    instrumentationScope: span.instrumentationScope,
    droppedAttributesCount: 0,
    droppedEventsCount: 0,
    droppedLinksCount: 0,
  };
}
