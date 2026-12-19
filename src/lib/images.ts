/** Shown on cards whose submitter did not upload an image. */
export const defaultResourceImage = "/images/default-resource.webp";

/** Photos for the sample practices ship with the app in public/images/samples. */
const samplePhotoPattern = /^samples\/[a-z0-9-]+\.webp$/;

export const samplePhotoPath = (slug: string) => `samples/${slug}.webp`;

/** Uploaded images are stored by file name and served by /api/uploads/[file]. */
export const resourceImageUrl = (imagePath: string | null | undefined) => {
  if (!imagePath) return defaultResourceImage;
  if (samplePhotoPattern.test(imagePath)) return `/images/${imagePath}`;
  return `/api/uploads/${encodeURIComponent(imagePath)}`;
};
