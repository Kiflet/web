// What a map is made of (docs/architecture.md, section 9): with MAP_TILES on, the
// platform's own, which Caddy serves at this app's address; without, pictures, with
// the backend's settings and defaults.
export interface Tiles {
  // A path is the platform's own, drawn in our colours (style.ts).
  url: string;
  // HTML, as the map shows it: whose they are, with a link.
  credit: string;
}

const CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const tiles = (): Tiles =>
  process.env.MAP_TILES === "on"
    ? { url: "/tiles/{z}/{x}/{y}.mvt", credit: CREDIT }
    : {
        url: process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        credit: process.env.MAP_TILE_ATTRIBUTION || CREDIT,
      };

export const isOwn = ({ url }: Tiles) => url.startsWith("/");
