/**
 * A made-up run along the Seine for the homepage.
 *
 * The coordinates are drawn by hand between public bridges. They come from no
 * real activity, so the page never shows where a user lives or runs.
 */

export interface DemoSong {
  title: string;
  artist: string;
  /** Seconds after the start of the run. */
  start: number;
  end: number;
}

export interface Point {
  x: number;
  y: number;
}

type LngLat = readonly [lng: number, lat: number];

const ROUTE: readonly LngLat[] = [
  [2.3196, 48.8641],
  [2.326, 48.8622],
  [2.3305, 48.8611],
  [2.3337, 48.8602],
  [2.338, 48.8591],
  [2.3424, 48.8584],
  [2.347, 48.8574],
  [2.3518, 48.8562],
  [2.3556, 48.8547],
  [2.3586, 48.8532],
  [2.3622, 48.8511],
  [2.3601, 48.8498],
  [2.3572, 48.8489],
  [2.3545, 48.8501],
  [2.351, 48.8513],
  [2.3472, 48.8525],
  [2.3438, 48.8537],
  [2.3408, 48.8553],
  [2.3368, 48.8573],
  [2.3322, 48.8586],
  [2.3288, 48.8595],
  [2.324, 48.8606],
  [2.3186, 48.8626],
  [2.3196, 48.8641],
];

const RIVER: readonly (readonly LngLat[])[] = [
  [
    [2.303, 48.8637],
    [2.3125, 48.8636],
    [2.319, 48.8632],
    [2.325, 48.8614],
    [2.3298, 48.8603],
    [2.3375, 48.8582],
    [2.3405, 48.8573],
    [2.3445, 48.857],
    [2.3492, 48.856],
    [2.3535, 48.8545],
    [2.3575, 48.8524],
    [2.3612, 48.8498],
    [2.365, 48.8465],
    [2.372, 48.841],
  ],
  [
    [2.3405, 48.8573],
    [2.3426, 48.8549],
    [2.3468, 48.8533],
    [2.3505, 48.8519],
    [2.354, 48.8508],
    [2.3572, 48.8498],
    [2.3612, 48.8498],
  ],
];

const BRIDGES: readonly {
  name: string;
  at: LngLat;
  side: "above" | "below";
}[] = [
  { name: "Concorde", at: [2.3196, 48.8641], side: "above" },
  { name: "Pont des Arts", at: [2.338, 48.8591], side: "above" },
  { name: "Pont Marie", at: [2.3586, 48.8532], side: "above" },
  { name: "Saint-Michel", at: [2.3438, 48.8537], side: "below" },
  { name: "Orsay", at: [2.324, 48.8606], side: "below" },
];

/** Title, artist and length in seconds. */
const PLAYLIST: readonly (readonly [string, string, number])[] = [
  ["1901", "Phoenix", 193],
  ["Lady", "Modjo", 222],
  ["D.A.N.C.E.", "Justice", 242],
  ["One More Time", "Daft Punk", 320],
  ["Nightcall", "Kavinsky", 258],
  ["Midnight City", "M83", 244],
  ["Sexy Boy", "Air", 298],
  ["1999", "Cassius", 213],
];

export const VIEW = { width: 1200, height: 520 } as const;

const EARTH_RADIUS_M = 6_371_000;
const CENTER: LngLat = [2.3385, 48.8566];
const PIXELS_PER_METER = 0.265;
const START_CLOCK_S = 19 * 3600;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function project([lng, lat]: LngLat): Point {
  const east =
    radians(lng - CENTER[0]) * Math.cos(radians(CENTER[1])) * EARTH_RADIUS_M;
  const north = radians(lat - CENTER[1]) * EARTH_RADIUS_M;
  return {
    x: VIEW.width / 2 + east * PIXELS_PER_METER,
    y: VIEW.height / 2 - north * PIXELS_PER_METER,
  };
}

/** Curve through every point (uniform Catmull-Rom). */
function smooth(points: readonly Point[], steps = 14): Point[] {
  const at = (i: number) =>
    points[Math.max(0, Math.min(points.length - 1, i))]!;
  const curve: Point[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const blend = (p0: number, p1: number, p2: number, p3: number) =>
        0.5 *
        (2 * p1 +
          (p2 - p0) * t +
          (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 +
          (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
      curve.push({
        x: blend(a.x, b.x, c.x, d.x),
        y: blend(a.y, b.y, c.y, d.y),
      });
    }
  }

  curve.push(at(points.length - 1));
  return curve;
}

const route = smooth(ROUTE.map(project));

const distances = route.reduce<number[]>((sums, point, i) => {
  const previous = route[i - 1];
  const step = previous
    ? Math.hypot(point.x - previous.x, point.y - previous.y)
    : 0;
  sums.push((sums[i - 1] ?? 0) + step);
  return sums;
}, []);

const routeLength = distances[distances.length - 1]!;

export const songs: DemoSong[] = [];
for (const [title, artist, length] of PLAYLIST) {
  const start = songs[songs.length - 1]?.end ?? 0;
  songs.push({ title, artist, start, end: start + length });
}

export const duration = songs[songs.length - 1]!.end;
export const totalKm = routeLength / PIXELS_PER_METER / 1000;

export const river = RIVER.map((arm) => toPath(smooth(arm.map(project))));
export const bridges = BRIDGES.map(({ name, at, side }) => ({
  name,
  side,
  ...project(at),
}));

function toPath(points: readonly Point[]): string {
  return points
    .map(({ x, y }, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}

/** Where the runner is, at a steady pace. */
export function positionAt(seconds: number): Point {
  const target = (seconds / duration) * routeLength;
  const next = distances.findIndex((distance) => distance >= target);
  if (next <= 0) return route[0]!;

  const [from, to] = [route[next - 1]!, route[next]!];
  const [low, high] = [distances[next - 1]!, distances[next]!];
  const ratio = high === low ? 0 : (target - low) / (high - low);
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
  };
}

/** The stretch of route covered between two moments. */
export function stretch(from: number, to: number): string {
  const inside = route.filter((_, i) => {
    const seconds = (distances[i]! / routeLength) * duration;
    return seconds > from && seconds < to;
  });
  return toPath([positionAt(from), ...inside, positionAt(to)]);
}

export function songIndexAt(seconds: number): number {
  const index = songs.findIndex((song) => seconds < song.end);
  return index === -1 ? songs.length - 1 : index;
}

export function clockAt(seconds: number, withSeconds = false): string {
  const total = START_CLOCK_S + Math.round(seconds);
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60];
  if (withSeconds) parts.push(total % 60);
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

export function kmAt(seconds: number): string {
  return ((seconds / duration) * totalKm).toFixed(1);
}

/** Coordinates as Strava would record them, for the matching table. */
export function coordinatesAt(seconds: number): string {
  const { x, y } = positionAt(seconds);
  const east = (x - VIEW.width / 2) / PIXELS_PER_METER;
  const north = (VIEW.height / 2 - y) / PIXELS_PER_METER;
  const degrees = (value: number) => (value * 180) / Math.PI;
  const lat = CENTER[1] + degrees(north / EARTH_RADIUS_M);
  const lng =
    CENTER[0] + degrees(east / (EARTH_RADIUS_M * Math.cos(radians(CENTER[1]))));
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
