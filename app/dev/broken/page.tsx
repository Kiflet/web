import { connection } from "next/server";

export default async function Page() {
  await connection();
  throw new Error("A page that fails, to see what a person sees");
}
