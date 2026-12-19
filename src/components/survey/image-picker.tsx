"use client";

import { useEffect, useMemo, useRef } from "react";
import { ImageIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export const acceptedImageTypes = ["image/png", "image/jpeg", "image/webp"];
export const maxImageSizeBytes = 2 * 1024 * 1024;

/** Returns an error message for a picked file, or null when it can be uploaded. */
export const checkImageFile = (file: File) => {
  if (!acceptedImageTypes.includes(file.type)) return "Choose a PNG, JPG or WEBP image.";
  if (file.size > maxImageSizeBytes) return "Images must be 2 MB or smaller.";
  return null;
};

export function ImagePicker({
  id,
  file,
  onChange,
  invalid,
  describedBy,
  disabled,
  existingImageUrl,
  onRemoveExisting,
}: {
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  /** An image already saved for this answer, shown until it is replaced or removed. */
  existingImageUrl?: string | null;
  onRemoveExisting?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={acceptedImageTypes.join(",")}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
          className="min-h-11 max-w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-border file:bg-background file:px-4 file:font-medium file:text-foreground hover:file:bg-muted focus-visible:outline-none focus-visible:file:ring-3 focus-visible:file:ring-ring/50"
        />
        {file || (existingImageUrl && onRemoveExisting) ? (
          <Button
            type="button"
            variant="ghost"
            onClick={file ? clear : onRemoveExisting}
            disabled={disabled}
          >
            <XIcon aria-hidden="true" />
            Remove image
          </Button>
        ) : null}
      </div>
      {previewUrl ? (
        // A blob preview cannot go through next/image, so a plain img is used here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Preview of the selected image"
          className="h-40 w-auto max-w-full rounded-lg border object-cover"
        />
      ) : existingImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={existingImageUrl}
          alt="The current image"
          className="h-40 w-auto max-w-full rounded-lg border object-cover"
        />
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ImageIcon aria-hidden="true" className="size-4" />
          No image selected. A default image will be used.
        </p>
      )}
    </div>
  );
}
