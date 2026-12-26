import "server-only";

import { cookies } from "next/headers";

type Options = NonNullable<Parameters<Awaited<ReturnType<typeof cookies>>["set"]>[2]>;

const sameSites = ["lax", "strict", "none"] as const;

export function parseSetCookie(header: string) {
  const [pair = "", ...attributes] = header.split(/;\s*/);
  const [name = "", ...rest] = pair.split("=");
  const value = rest.join("=");
  const options: Options = {};
  for (const attribute of attributes) {
    const [key = "", ...of] = attribute.split("=");
    const set = of.join("=");
    switch (key.toLowerCase()) {
      case "path":
        options.path = set;
        break;
      case "domain":
        options.domain = set;
        break;
      case "max-age":
        options.maxAge = Number(set);
        break;
      case "expires":
        options.expires = new Date(set);
        break;
      case "httponly":
        options.httpOnly = true;
        break;
      case "secure":
        options.secure = true;
        break;
      case "samesite":
        options.sameSite = sameSites.find((s) => s === set.toLowerCase());
        break;
    }
  }
  return { name, value, options };
}

// Gives the browser the cookies the API set, as they came: their names, values
// and attributes are the API's alone. Only a server action or a route handler
// can call it.
export async function passCookies(response: Response) {
  const jar = await cookies();
  for (const header of response.headers.getSetCookie()) {
    const { name, value, options } = parseSetCookie(header);
    // Next.js encodes a value, and the API reads it as it stands.
    if (encodeURIComponent(value) !== value) {
      throw new Error(`The cookie ${name} would not pass through unchanged`);
    }
    jar.set(name, value, options);
  }
}
