// Writes dist/ from tokens.json: the CSS variables, Tailwind's theme and the
// typed object the driver app reads. The result is committed, so nothing has
// to be built before `pnpm dev`; tokens.test.ts fails when it is out of date.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export function build(tokens) {
  const themed = Object.entries(tokens.themed);
  const fixed = Object.entries(tokens.fixed);
  const names = [...themed, ...fixed].map(([name]) => name);
  const note = "Written by build.mjs from tokens.json. Don't edit it by hand.";

  const block = (theme, indent = "  ") =>
    [
      `${indent}color-scheme: ${theme === "day" ? "light" : "dark"};`,
      ...themed.map(([name, value]) => `${indent}--${name}: ${value[theme]};`),
    ].join("\n");

  const css = `/* ${note} */
:root {
${block("day")}
${fixed.map(([name, { value }]) => `  --${name}: ${value};`).join("\n")}
}

/* Printed by day, whatever is on the screen. */
@media screen and (prefers-color-scheme: dark) {
  :root:not([data-theme="day"]) {
${block("night", "    ")}
  }
}

@media screen {
  [data-theme="night"] {
${block("night", "    ")}
  }
}
`;

  const theme = `/* ${note} */
@theme inline {
  --color-*: initial;
  --color-transparent: transparent;
  --color-white: #ffffff;
  --color-current: currentColor;
${names.map((name) => `  --color-${name}: var(--${name});`).join("\n")}
  --radius-*: initial;
${Object.entries(tokens.radius)
  .map(([name, px]) => `  --radius-${name}: ${px}px;`)
  .join("\n")}
}
`;

  const colours = (theme) => ({
    ...Object.fromEntries(themed.map(([name, value]) => [name, value[theme]])),
    ...Object.fromEntries(fixed.map(([name, { value }]) => [name, value])),
  });
  const json = (value) => JSON.stringify(value, null, 2);

  const js = `// ${note}
export const themes = ${json({ day: colours("day"), night: colours("night") })};
export const status = ${json(tokens.status)};
export const radius = ${json(tokens.radius)};
export const font = ${json(tokens.font)};
`;

  const union = (list) => list.map((name) => `  | "${name}"`).join("\n");
  const dts = `// ${note}
export type Colour =
${union(names)};
export type Status =
${union(Object.keys(tokens.status))};
export interface StatusLook {
  background?: Colour;
  text: Colour;
  border?: Colour;
  dashed?: boolean;
  struck?: boolean;
}
export declare const themes: Record<"day" | "night", Record<Colour, string>>;
export declare const status: Record<Status, StatusLook>;
export declare const radius: Record<${Object.keys(tokens.radius)
    .map((name) => `"${name}"`)
    .join(" | ")}, number>;
export declare const font: Record<${Object.keys(tokens.font)
    .map((name) => `"${name}"`)
    .join(" | ")}, string>;
`;

  return { "tokens.css": css, "theme.css": theme, "index.js": js, "index.d.ts": dts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tokens = JSON.parse(readFileSync(here("tokens.json"), "utf8"));
  mkdirSync(here("dist"), { recursive: true });
  for (const [file, text] of Object.entries(build(tokens))) {
    writeFileSync(here(`dist/${file}`), text);
  }
}
