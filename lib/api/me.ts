import "server-only";

import { cache } from "react";

import { answer } from "./answer";
import { api } from "./server";

// The person whose request this is, asked for once a request.
export const getMe = cache(async () => answer(api().GET("/me")));
