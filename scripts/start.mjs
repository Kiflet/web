// Serves the production build as the container does (Dockerfile): the
// standalone server, with its assets beside it.
import { cpSync } from "node:fs";

cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
await import("../.next/standalone/server.js");
