import type { Schema } from "@kiflet/api";

// Why the API didn't do what was asked. The words are in the reader's language.
export interface Refusal {
  status: number;
  code: string;
  message: string;
  // What is wrong with each field, by its name.
  fields: Record<string, string>;
  // To quote when asking for help.
  requestId?: string;
  // How long to wait before asking again, in seconds.
  retryAfter?: number;
  // What someone else changed meanwhile, as it is now, and its version.
  current?: unknown;
  version?: string;
}

export type Answer<T> =
  // `version` is what an edit of it gives back (lib/api/edit.ts).
  | { data: T; version?: string; refusal?: undefined }
  | { data?: undefined; version?: undefined; refusal: Refusal };

export interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

const said = (error: unknown): Partial<Schema<"Error">["error"]> =>
  (typeof error === "object" && (error as Partial<Schema<"Error">> | null)?.error) || {};

// What the API answered, or why it refused. An API that can't be reached is a
// refusal too, so that a form keeps what was typed.
export async function answer<T>(call: Promise<Result<T>>): Promise<Answer<T>> {
  let result: Result<T>;
  try {
    result = await call;
  } catch (error) {
    console.error("The API didn't answer:", error);
    return { refusal: { status: 503, code: "unreachable", message: "", fields: {} } };
  }
  const { data, error, response } = result;
  const version = response.headers.get("etag") ?? undefined;
  if (response.ok) return { data: data as T, version };
  const { code = "", message = "", fields = {}, request_id } = said(error);
  return {
    refusal: {
      status: response.status,
      code,
      message,
      fields,
      requestId: request_id ?? response.headers.get("x-request-id") ?? undefined,
      retryAfter: Number(response.headers.get("retry-after")) || undefined,
      current: (error as { current?: unknown } | undefined)?.current,
      version,
    },
  };
}

// What a failed call throws. Next.js hides an error's message from the browser
// but shows its digest, which the error page gives as the number to quote.
export class ApiError extends Error {
  readonly digest?: string;
  readonly status: number;
  readonly code: string;

  constructor({ status, code, message, requestId }: Refusal) {
    super(`The API answered ${status} ${code}: ${message}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.digest = requestId;
  }
}
