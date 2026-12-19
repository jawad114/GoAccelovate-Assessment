"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

/**
 * Starts PostHog on the public site only (it is rendered by the public layout). Page
 * views are captured on every client-side navigation, and sessions come with them.
 * Without a key nothing loads. Admin pages are filtered out as a second safeguard.
 */
export function PostHogProvider() {
  useEffect(() => {
    if (!key || posthog.__loaded) return;
    posthog.init(key, {
      api_host: host,
      capture_pageview: "history_change",
      capture_pageleave: true,
      person_profiles: "identified_only",
      autocapture: false,
      before_send: (event) =>
        event && typeof window !== "undefined" && window.location.pathname.startsWith("/admin")
          ? null
          : event,
    });
  }, []);
  return null;
}
