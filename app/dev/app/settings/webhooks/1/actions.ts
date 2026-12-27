"use server";

export async function secret(): Promise<string> {
  return "whsec_a-sample-that-signs-nothing";
}
