import { answer } from "@/lib/api/answer";
import { api } from "@/lib/api/server";

const to = (location: string, cookies: string[] = []) =>
  new Response(null, {
    status: 303,
    headers: [
      ["location", location],
      ...cookies.map((c): [string, string] => ["set-cookie", c]),
    ],
  });

// Ends the session: a form of its own, so that it works from this app's pages
// and the Go app's, and the browser forgets the pages it had. Whether another
// site sent it is for the API to say, from the browser's own word for it.
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  let cookies: string[] = [];
  const { refusal } = await answer(
    api()
      .DELETE("/session", { headers: site ? { "sec-fetch-site": site } : {} })
      .then((result) => {
        cookies = result.response.headers.getSetCookie();
        return result;
      }),
  );
  if (refusal?.status === 403) return new Response("Refused", { status: 403 });
  // It couldn't be ended, so they are still signed in.
  return refusal ? to("/app") : to("/login?signed-out", cookies);
}
