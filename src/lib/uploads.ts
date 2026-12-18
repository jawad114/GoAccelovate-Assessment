import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const maxImageBytes = 2 * 1024 * 1024;
export const allowedImageTypes = ["image/png", "image/jpeg", "image/webp"] as const;

/** Stored file names are always a UUID with a .webp extension. */
const storedNamePattern = /^[0-9a-f-]{36}\.webp$/;

/**
 * Images live on disk in UPLOAD_DIR. On Railway that is a volume mounted at /data, so
 * files survive redeploys; locally it defaults to ./uploads (git-ignored).
 */
export const uploadDir = () =>
  // Resolved at run time; telling the bundler so stops it tracing the whole project.
  path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "uploads");

export class ImageUploadError extends Error {}

const sharpFormats: Record<(typeof allowedImageTypes)[number], string[]> = {
  "image/png": ["png"],
  "image/jpeg": ["jpeg", "jpg"],
  "image/webp": ["webp"],
};

/**
 * Validates and stores an uploaded image. The bytes are decoded with sharp, so a file that
 * only claims to be an image is rejected; the stored copy is re-encoded as WebP, resized to
 * at most 1600px wide and stripped of metadata such as GPS location.
 */
export const saveImage = async (file: File) => {
  if (file.size === 0) throw new ImageUploadError("The image file is empty.");
  if (file.size > maxImageBytes) throw new ImageUploadError("Images must be 2 MB or smaller.");
  const declaredType = allowedImageTypes.find((type) => type === file.type);
  if (!declaredType) throw new ImageUploadError("Upload a PNG, JPG or WEBP image.");

  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    const metadata = await sharp(input).metadata();
    if (!metadata.format || !sharpFormats[declaredType].includes(metadata.format)) {
      throw new ImageUploadError("The file does not match its image type.");
    }
    output = await sharp(input)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch (error) {
    if (error instanceof ImageUploadError) throw error;
    throw new ImageUploadError("The image could not be read. Try a different file.");
  }

  const name = `${randomUUID()}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), output);
  return name;
};

/** Reads a stored image, or returns null for unknown or unsafe names. */
export const readImage = async (name: string) => {
  if (!storedNamePattern.test(name)) return null;
  try {
    return await readFile(path.join(uploadDir(), name));
  } catch {
    return null;
  }
};
