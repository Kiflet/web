import { context, propagation, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { W3CTraceContextPropagator } from "@opentelemetry/core";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  SamplingDecision,
  TracerProvider,
  type ReadableSpan,
  type Sampler,
  type SpanExporter,
} from "@opentelemetry/sdk-trace";

import { said } from "./said";

// A trace begins with a request, and with nothing else Next.js does, such as
// loading every page's module as it starts. Not with what is asked for every few
// seconds, or with every page, and tells nothing: whether this server is well,
// and its own files.
const QUIET = /^\/(healthz|_next|icon\.svg)([/?]|$)/;

const worthATrace: Sampler = {
  shouldSample(_parent, _trace, _name, _kind, attributes) {
    const target = attributes["http.target"];
    const asked = typeof target === "string" && !QUIET.test(target);
    return {
      decision: asked ? SamplingDecision.RECORD_AND_SAMPLED : SamplingDecision.NOT_RECORD,
    };
  },
  toString: () => "WorthATrace",
};

// Every span is written anew on its way out: nothing else may export.
export function careful(next: SpanExporter): SpanExporter {
  return {
    export: (spans: ReadableSpan[], done) => next.export(spans.map(said), done),
    forceFlush: () => next.forceFlush?.() ?? Promise.resolve(),
    shutdown: () => next.shutdown(),
  };
}

// Sends this server's traces to the collector (docs/architecture.md, section
// 14). A collector that is away costs the traces and nothing else.
export function startTracing(endpoint: string, exporter?: SpanExporter): TracerProvider {
  // Its span for a fetch has the address in its name; lib/api/server.ts has ours.
  process.env.NEXT_OTEL_FETCH_DISABLED = "1";
  const provider = new TracerProvider({
    resource: resourceFromAttributes({ "service.name": "kiflet-web" }),
    sampler: new ParentBasedSampler({ root: worthATrace }),
    spanProcessors: [
      new BatchSpanProcessor({
        exporter: careful(
          exporter ??
            new OTLPTraceExporter({ url: `${endpoint}/v1/traces`, timeoutMillis: 5_000 }),
        ),
        scheduledDelayMillis: 1_000,
      }),
    ],
  });
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  propagation.setGlobalPropagator(new W3CTraceContextPropagator());
  trace.setGlobalTracerProvider(provider);
  return provider;
}
