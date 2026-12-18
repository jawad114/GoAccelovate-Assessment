import "server-only";
import { NextResponse } from "next/server";
import { AuthorisationError } from "@/lib/auth/session";

/** Turns a thrown authorisation error into the matching JSON response. */
export const handleApiError = (error: unknown) => {
  if (error instanceof AuthorisationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
};
