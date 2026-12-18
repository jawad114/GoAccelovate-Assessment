"use client";

import { useCallback, useState } from "react";
import type { GeoPoint } from "@/lib/directory/search-params";

export type GeolocationStatus = "idle" | "locating" | "denied" | "unavailable" | "error";

const messages: Record<Exclude<GeolocationStatus, "idle" | "locating">, string> = {
  denied:
    "Location access was blocked. You can allow it in your browser settings, or search by city or ZIP code instead.",
  unavailable: "Your browser does not support location. Search by city or ZIP code instead.",
  error: "We could not find your location. Please try again, or search by city or ZIP code.",
};

/** Wraps navigator.geolocation with friendly status messages for each failure. */
export function useGeolocation() {
  const [status, setStatus] = useState<GeolocationStatus>("idle");

  const locate = useCallback(
    () =>
      new Promise<GeoPoint | null>((resolve) => {
        if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
          setStatus("unavailable");
          resolve(null);
          return;
        }
        setStatus("locating");
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setStatus("idle");
            resolve({ lat: position.coords.latitude, lng: position.coords.longitude });
          },
          (error) => {
            setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "error");
            resolve(null);
          },
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
        );
      }),
    [],
  );

  const message = status === "idle" || status === "locating" ? null : messages[status];
  return { status, message, locate, reset: () => setStatus("idle") };
}
