import { NextResponse } from "next/server";
import { readImage } from "@/lib/uploads";

export async function GET(_request: Request, { params }: RouteContext<"/api/uploads/[file]">) {
  const { file } = await params;
  const image = await readImage(file);
  if (!image) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      // File names are random and never reused, so the bytes can be cached for good.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
