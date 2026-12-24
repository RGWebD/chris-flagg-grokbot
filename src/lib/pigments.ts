export type Swatch = { hex: string; name: string; share: number };

const NAMED: { name: string; rgb: [number, number, number] }[] = [
  { name: "Paper Cream", rgb: [244, 237, 224] },
  { name: "Warm Ivory", rgb: [251, 247, 239] },
  { name: "Pen and Ink", rgb: [43, 42, 39] },
  { name: "Sepia", rgb: [90, 70, 52] },
  { name: "Burnt Sienna", rgb: [156, 90, 60] },
  { name: "Yellow Ochre", rgb: [201, 162, 77] },
  { name: "Cerulean Sky", rgb: [94, 143, 180] },
  { name: "Sap Green", rgb: [110, 127, 79] },
  { name: "Brick Red", rgb: [168, 72, 58] },
  { name: "Ultramarine", rgb: [54, 78, 126] },
  { name: "Raw Umber", rgb: [115, 84, 56] },
  { name: "Naples Yellow", rgb: [226, 196, 122] },
];

function dist(a: [number, number, number], b: [number, number, number]): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function nearestName(rgb: [number, number, number]): string {
  let best = NAMED[0];
  let bestD = Infinity;
  for (const swatch of NAMED) {
    const d = dist(rgb, swatch.rgb);
    if (d < bestD) {
      bestD = d;
      best = swatch;
    }
  }
  return best.name;
}

export async function extractPigments(src: string, count = 6): Promise<Swatch[]> {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  const size = 80;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const buckets = new Map<string, { rgb: [number, number, number]; n: number }>();

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 200) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max > 245 && min > 230) continue;
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const current = buckets.get(key);
    if (current) {
      current.n += 1;
      current.rgb = [
        Math.round((current.rgb[0] * (current.n - 1) + r) / current.n),
        Math.round((current.rgb[1] * (current.n - 1) + g) / current.n),
        Math.round((current.rgb[2] * (current.n - 1) + b) / current.n),
      ];
    } else {
      buckets.set(key, { rgb: [r, g, b], n: 1 });
    }
  }

  const ranked = [...buckets.values()].sort((a, b) => b.n - a.n);
  const picked: typeof ranked = [];
  for (const candidate of ranked) {
    if (picked.every((p) => dist(p.rgb, candidate.rgb) > 900)) {
      picked.push(candidate);
    }
    if (picked.length >= count) break;
  }
  const total = picked.reduce((sum, p) => sum + p.n, 0) || 1;
  return picked.map((p) => ({
    hex: toHex(p.rgb[0], p.rgb[1], p.rgb[2]),
    name: nearestName(p.rgb),
    share: p.n / total,
  }));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read painting pixels"));
    img.src = src;
  });
}
