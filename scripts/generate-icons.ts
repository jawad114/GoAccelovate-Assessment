/**
 * Builds the app icons in public/icons from one SVG mark: a white map pin with a cross on
 * the brand colour. Run with `pnpm icons` after changing the mark or the colour.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { themeColour } from "../src/constants/app";

const outDir = path.join(process.cwd(), "public", "icons");

const pin = `
  <path d="M16 2C10.2 2 5.5 6.6 5.5 12.4 5.5 20.2 16 30 16 30s10.5-9.8 10.5-17.6C26.5 6.6 21.8 2 16 2Z" fill="#ffffff"/>
  <path d="M14.4 7.5h3.2v3.3h3.3V14h-3.3v3.3h-3.2V14h-3.3v-3.2h3.3z" fill="${themeColour}"/>`;

/** `scale` is how much of the canvas the pin fills; maskable icons keep it in the safe zone. */
const svg = (size: number, scale: number, rounded: boolean) => {
  const inner = size * scale;
  const offset = (size - inner) / 2;
  const radius = rounded ? size * 0.22 : 0;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" rx="${radius}" fill="${themeColour}"/>
      <g transform="translate(${offset} ${offset}) scale(${inner / 32})">${pin}</g>
    </svg>`,
  );
};

const icons = [
  { file: "icon-192.png", size: 192, scale: 0.7, rounded: true },
  { file: "icon-512.png", size: 512, scale: 0.7, rounded: true },
  { file: "maskable-192.png", size: 192, scale: 0.5, rounded: false },
  { file: "maskable-512.png", size: 512, scale: 0.5, rounded: false },
  { file: "apple-touch-icon.png", size: 180, scale: 0.62, rounded: false },
];

const main = async () => {
  await mkdir(outDir, { recursive: true });
  for (const icon of icons) {
    await sharp(svg(icon.size, icon.scale, icon.rounded))
      .png()
      .toFile(path.join(outDir, icon.file));
    console.log(`Wrote public/icons/${icon.file}`);
  }
};

void main();
