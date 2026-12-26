// Plain geometry for the route sketch (components/road/route-sketch.tsx).
export type LatLng = readonly [lat: number, lng: number];
export type Point = readonly [x: number, y: number];

export interface Box {
  south: number;
  north: number;
  west: number;
  east: number;
}

// Fits the box in the picture, keeping its shape. Ethiopia is close enough to
// the equator for a degree to be the same length both ways.
export function projection(box: Box, width: number, height: number) {
  const scale = Math.min(width / (box.east - box.west), height / (box.north - box.south));
  const left = (width - scale * (box.east - box.west)) / 2;
  const top = (height - scale * (box.north - box.south)) / 2;
  return ([lat, lng]: LatLng): Point => [
    Math.round((left + (lng - box.west) * scale) * 10) / 10,
    Math.round((top + (box.north - lat) * scale) * 10) / 10,
  ];
}

// The box that puts these points in a picture of this size, with at least a
// margin around them for the towns' names.
export function around(
  points: readonly LatLng[],
  width: number,
  height: number,
  margin: number,
): Box {
  const lats = points.map(([lat]) => lat);
  const lngs = points.map(([, lng]) => lng);
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
  const degree = Math.min(
    (width - 2 * margin) / Math.max(east - west, 0.2),
    (height - 2 * margin) / Math.max(north - south, 0.2),
  );
  const [lat, lng] = [(south + north) / 2, (west + east) / 2];
  const [up, across] = [height / degree / 2, width / degree / 2];
  return { south: lat - up, north: lat + up, west: lng - across, east: lng + across };
}

// The share of a route's length at which it reaches one of its points.
export function shareAt(points: readonly LatLng[], index: number): number {
  const lengths = points
    .slice(1)
    .map(([lat, lng], i) => Math.hypot(lat - points[i]![0], lng - points[i]![1]));
  const sum = (part: number[]) => part.reduce((a, b) => a + b, 0);
  return sum(lengths) === 0 ? 0 : sum(lengths.slice(0, index)) / sum(lengths);
}

// The point a share of the way along a line, the direction it heads there in
// degrees, and the line up to it.
export function along(line: readonly Point[], share: number) {
  const lengths = line.slice(1).map((p, i) => {
    const [x, y] = line[i]!;
    return Math.hypot(p[0] - x, p[1] - y);
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  let left = total * Math.min(1, Math.max(0, share));
  for (const [i, length] of lengths.entries()) {
    if (left <= length || i === lengths.length - 1) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const part = length === 0 ? 0 : left / length;
      const point: Point = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
      const heading = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      return { point, heading, travelled: [...line.slice(0, i + 1), point] };
    }
    left -= length;
  }
  throw new Error("A line needs two points");
}

export const path = (line: readonly Point[]) =>
  `M${line.map(([x, y]) => `${x} ${y}`).join("L")}`;
