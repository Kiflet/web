// The pictures a map is made of, with the backend's settings and defaults, until
// the platform serves its own (docs/architecture.md, section 9).
export interface Tiles {
  url: string;
  // HTML, as the map shows it: whose they are, with a link.
  credit: string;
}

export const tiles = (): Tiles => ({
  url: process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  credit:
    process.env.MAP_TILE_ATTRIBUTION ||
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
});
