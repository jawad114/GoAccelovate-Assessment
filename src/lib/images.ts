/** Shown on cards whose submitter did not upload an image. */
export const defaultResourceImage = "/images/default-resource.svg";

/** Uploaded images are stored by file name and served by /api/uploads/[file]. */
export const resourceImageUrl = (imagePath: string | null | undefined) =>
  imagePath ? `/api/uploads/${encodeURIComponent(imagePath)}` : defaultResourceImage;
