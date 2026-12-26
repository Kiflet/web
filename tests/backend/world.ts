// What happens outside the browser: the driver's app, and the texts people get.
import { randomUUID } from "node:crypto";

import { createKifletClient, type Schema } from "@kiflet/api";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:8080";
const SANDBOX = process.env.SANDBOX_URL ?? "http://localhost:8091";

// The demo company's drivers (the backend's README).
const PIN = "2580";

// A signature and a photo, as small as they come.
const SIGNATURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PHOTO =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABsSFBcUERsXFhceHBsgKEIrKCUlKFE6PTBCYFVlZF9VXVtqeJmBanGQc1tdhbWGkJ6jq62rZ4C8ybqmx5moq6T/2wBDARweHigjKE4rK06kbl1upKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKT/wAARCAAGAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKAIv//Z";

export class DriversPhone {
  private constructor(private readonly client: ReturnType<typeof createKifletClient>) {}

  static async of(phone: string) {
    const { data } = await createKifletClient({ baseUrl: `${API}/api/v1` }).POST(
      "/driver/login",
      { body: { phone, pin: PIN, device_id: randomUUID() } },
    );
    if (!data) throw new Error(`The driver ${phone} couldn't sign in`);
    return new DriversPhone(
      createKifletClient({
        baseUrl: `${API}/api/v1`,
        headers: { Authorization: `Bearer ${data.token}` },
      }),
    );
  }

  private async sync(body: Schema<"SyncRequest">) {
    const { data, error } = await this.client.POST("/driver/sync", { body });
    if (!data) throw new Error(`The sync was refused: ${JSON.stringify(error)}`);
    const refused = data.results?.find(({ ok }) => !ok);
    if (refused) throw new Error(`Not taken: ${JSON.stringify(refused)}`);
    return data;
  }

  // The driver's loads that are in one of these statuses.
  async loads(...statuses: string[]) {
    const { shipments } = await this.sync({});
    return (shipments ?? []).filter(({ status }) => statuses.includes(status));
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

interface SandboxPhone {
  texts: { body: string }[] | null;
}

// Waits for a text to a phone that matches, and gives what matched.
export async function textTo(phone: string, wanted: RegExp): Promise<string> {
  for (let tries = 0; tries < 40; tries++) {
    const answer = await fetch(`${SANDBOX}/api/phones/${phone}`);
    const { texts } = (await answer.json()) as SandboxPhone;
    for (const { body } of (texts ?? []).toReversed()) {
      const found = wanted.exec(body);
      if (found) return found[1] ?? found[0];
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`No text to ${phone} says ${wanted}`);
}
