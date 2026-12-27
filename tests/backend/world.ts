// What happens outside the browser: the driver's app, and the texts people get.
import { randomInt, randomUUID } from "node:crypto";

import { createKifletClient, type Schema } from "@kiflet/api";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:8080";
const SANDBOX = process.env.SANDBOX_URL ?? "http://localhost:8091";
const MAIL = process.env.MAIL_URL ?? "http://localhost:8025";

// The demo company's drivers (the backend's README).
const PIN = "2580";
// What pays from a wallet of the sandbox.
export const WALLET_PIN = "1234";

// A signature and a photo, as small as they come.
const SIGNATURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PHOTO =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABsSFBcUERsXFhceHBsgKEIrKCUlKFE6PTBCYFVlZF9VXVtqeJmBanGQc1tdhbWGkJ6jq62rZ4C8ybqmx5moq6T/2wBDARweHigjKE4rK06kbl1upKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKT/wAARCAAGAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKAIv//Z";

// The API as someone with an address of their own, since each address may sign in
// only so often.
const caller = (headers: Record<string, string> = {}) =>
  createKifletClient({
    baseUrl: `${API}/api/v1`,
    headers: {
      "X-Forwarded-For": `10.200.${randomInt(256)}.${randomInt(256)}`,
      ...headers,
    },
  });

export class DriversPhone {
  private constructor(private readonly client: ReturnType<typeof caller>) {}

  static async of(phone: string) {
    const { data } = await caller().POST("/driver/login", {
      body: { phone, pin: PIN, device_id: randomUUID() },
    });
    if (!data) throw new Error(`The driver ${phone} couldn't sign in`);
    return new DriversPhone(caller({ Authorization: `Bearer ${data.token}` }));
  }

  private async sync(body: Schema<"SyncRequest">) {
    const { data, error } = await this.client.POST("/driver/sync", { body });
    if (!data) throw new Error(`The sync was refused: ${JSON.stringify(error)}`);
    // A delivery of a load that was given away is kept, for the office to decide on.
    const refused = data.results?.find(
      ({ ok, code }) => !ok && code !== "held_for_review",
    );
    if (refused) throw new Error(`Not taken: ${JSON.stringify(refused)}`);
    return data;
  }

  // Whether a driver can sign in to their app with this PIN.
  static async opens(phone: string, pin: string) {
    const { response } = await caller().POST("/driver/login", {
      body: { phone, pin, device_id: randomUUID() },
    });
    return response.ok;
  }

  // The driver's loads that are in one of these statuses.
  async loads(...statuses: string[]) {
    const { shipments } = await this.sync({});
    return (shipments ?? []).filter(({ status }) => statuses.includes(status));
  }

  // Moves a load on, or says what went wrong with it.
  async report(shipment: string, status: string, reason?: string, note?: string) {
    await this.sync({
      statuses: [
        {
          client_id: randomUUID(),
          shipment_id: shipment,
          status,
          reason,
          note,
          recorded_at: new Date().toISOString(),
        },
      ],
    });
  }

  // Says where the truck with a load is, and how fast it goes, in km/h.
  async drives(shipment: string, lat: number, lng: number, kph: number) {
    await this.sync({
      locations: [
        {
          client_id: randomUUID(),
          shipment_id: shipment,
          lat,
          lng,
          speed: kph,
          accuracy: 8,
          recorded_at: new Date().toISOString(),
        },
      ],
    });
  }

  async deliver(shipment: string, to: string) {
    await this.sync({
      pods: [
        {
          client_id: randomUUID(),
          shipment_id: shipment,
          recipient_name: to,
          signature: SIGNATURE,
          photos: [PHOTO],
          location_reason: "other",
          recorded_at: new Date().toISOString(),
        },
      ],
    });
  }
}

// A mobile number nobody has yet: a second run on the same backend is someone
// else, with limits of their own.
export const newPhone = () => `0911${String(randomInt(1_000_000)).padStart(6, "0")}`;

interface SandboxPhone {
  texts: { body: string }[] | null;
}

// Waits until the newest of some messages that matches gives what matched.
async function arrived(
  messages: () => Promise<string[]>,
  wanted: RegExp,
  not?: string,
): Promise<string> {
  for (let tries = 0; tries < 40; tries++) {
    for (const message of await messages()) {
      const [all, part = all] = wanted.exec(message) ?? [];
      if (part && part !== not) return part;
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`Nothing came that says ${wanted}`);
}

// Waits for a text to a phone that matches, and gives what matched. `not` is
// what an earlier text said.
export const textTo = (phone: string, wanted: RegExp, not?: string) =>
  arrived(
    async () => {
      const answer = await fetch(`${SANDBOX}/api/phones/${phone}`);
      const { texts } = (await answer.json()) as SandboxPhone;
      return (texts ?? []).map(({ body }) => body).toReversed();
    },
    wanted,
    not,
  );

interface Mailbox {
  messages: { ID: string }[];
}

// The same for an email.
export const emailTo = (address: string, wanted: RegExp) =>
  arrived(async () => {
    const query = new URLSearchParams({ query: `to:"${address}"` });
    const found = await fetch(`${MAIL}/api/v1/search?${query}`);
    const { messages } = (await found.json()) as Mailbox;
    return Promise.all(
      messages.map(async ({ ID }) => {
        const answer = await fetch(`${MAIL}/api/v1/message/${ID}`);
        return ((await answer.json()) as { Text: string }).Text;
      }),
    );
  }, wanted);

// Whether someone can sign in to the office with this password.
export async function opensOffice(identifier: string, password: string) {
  const { response } = await caller().POST("/session", {
    body: { identifier, password },
  });
  return response.ok;
}

// Whether the Go app shows someone its pages, by their browser's session.
export async function opensGoApp(cookie: string) {
  const answer = await fetch(`${API}/app/account`, {
    headers: { cookie },
    redirect: "manual",
  });
  return answer.ok;
}

// The API as someone in an office, in a browser of their own.
export async function signedIn(identifier: string, password: string) {
  const { response, error } = await caller().POST("/session", {
    body: { identifier, password },
  });
  if (error) throw new Error(`${identifier} can't sign in: ${JSON.stringify(error)}`);
  const [cookie = ""] = response.headers.getSetCookie().map((c) => c.split(";")[0]);
  return caller({ cookie });
}

// The API as the demo company's admin.
const office = () => signedIn("demo@kiflet.et", "kiflet-demo");

// A company of its own, on its free trial, and its first admin.
export async function newCompany(company: string) {
  const [phone, password] = [newPhone(), "one-of-my-own"];
  const email = `${phone}@example.com`;
  const { response, error } = await caller().POST("/signup", {
    body: { company, full_name: "Meron Haile", email, phone, password },
  });
  if (error) throw new Error(`${company} wasn't taken: ${JSON.stringify(error)}`);
  const [cookie = ""] = response.headers.getSetCookie().map((c) => c.split(";")[0]);
  const code = await textTo(phone, /\b\d{6}\b/);
  const { error: refused } = await caller({ cookie }).POST("/signup/verify", {
    body: { code },
  });
  if (refused) throw new Error(`${company} wasn't made: ${JSON.stringify(refused)}`);
  return { phone, email, password };
}

// Loads of one customer that wait for a driver, to these towns, in this order.
export async function booked(
  customer: Schema<"Party">,
  ...loads: { to: string; priority?: Schema<"Priority"> }[]
) {
  const api = await office();
  const numbers: Schema<"Shipment">[] = [];
  for (const { to, priority } of loads) {
    const { data, error } = await api.POST("/shipments", {
      body: {
        customer,
        priority,
        origin: { city: "Addis Ababa", address: "Kality, gate 3" },
        destination: { city: to, address: "Main road" },
        cargo: { description: "Cement" },
      },
    });
    if (!data) throw new Error(`Not booked: ${JSON.stringify(error)}`);
    numbers.push(data);
  }
  return numbers;
}

// Resolves a load's alerts: while one is open, the same again raises no other.
export async function settle(shipment: string) {
  const api = await office();
  const { data, error } = await api.GET("/alerts", {
    params: { query: { per_page: 100 } },
  });
  if (!data) throw new Error(`No alerts: ${JSON.stringify(error)}`);
  const its = data.alerts.filter((alert) => alert.shipment?.id === shipment);
  await Promise.all(
    its.map(({ id }) =>
      api.POST("/alerts/{id}/resolve", { params: { path: { id } }, body: {} }),
    ),
  );
}

// Someone new in the demo company's office, who has chosen their own password.
export async function colleague(name: string, role?: string) {
  const phone = newPhone();
  const { credential } = await invited(name, phone, role);
  const api = await signedIn(phone, credential.value!);
  const password = "one-of-my-own";
  const { error } = await api.POST("/me/password", { body: { new_password: password } });
  if (error) throw new Error(`No password of their own: ${JSON.stringify(error)}`);
  return { phone, password };
}

// Someone invited to the demo company's office, with the password they were
// given.
export async function invited(name: string, phone: string, role = "dispatcher") {
  const { data, error } = await (
    await office()
  ).POST("/team", { body: { full_name: name, phone, role } });
  if (!data) throw new Error(`${name} wasn't invited: ${JSON.stringify(error)}`);
  return data;
}
