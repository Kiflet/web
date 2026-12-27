import { createKifletClient } from "@kiflet/api";
import { QueryCache, QueryClient } from "@tanstack/react-query";

import { answer, ApiError } from "./answer";
import { signInAgain } from "./gate";

// The API as the browser calls it, on this app's own address.
const client = createKifletClient({ baseUrl: "/api/v1" });

type Call<T> = Parameters<typeof answer<T>>[0];

export const asked = <T>(ask: (api: typeof client) => Call<T>) => answer(ask(client));

// What a query shows, or the error it keeps.
export async function fetched<T>(ask: (api: typeof client) => Call<T>): Promise<T> {
  const { data, refusal } = await asked(ask);
  if (refusal) throw new ApiError(refusal);
  return data;
}

// The dashboard's queries. One that finds the session has ended leads to signing
// in, and back.
export function dashboardQueries() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        const { pathname, search } = window.location;
        const to = signInAgain(error, pathname + search);
        if (to) window.location.assign(to);
      },
    }),
    defaultOptions: {
      queries: {
        // The live socket says when something changed; a tab that comes back
        // after a minute asks anyway.
        staleTime: 60_000,
        retry: (tries, error) =>
          tries < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
}
