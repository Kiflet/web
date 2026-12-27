import {
  context,
  propagation,
  SpanKind,
  SpanStatusCode,
  trace,
} from "@opentelemetry/api";

import { OURS } from "./said";

// A call to the API, as a span of the request it is made for. The API is told
// of it, so that what it does is in the same trace. Without a collector both
// do nothing.
export function traced(
  request: Request,
  send: () => Promise<Response>,
): Promise<Response> {
  return trace
    .getTracer(OURS)
    .startActiveSpan("call the API", { kind: SpanKind.CLIENT }, async (span) => {
      propagation.inject(context.active(), request.headers, {
        set: (headers, name, value) => headers.set(name, value),
      });
      try {
        const response = await send();
        span.setAttribute("http.status_code", response.status);
        if (response.status >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
        return response;
      } catch (error) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    });
}
