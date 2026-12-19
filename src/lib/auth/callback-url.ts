/** Only ever return to a page inside the admin portal, never to another site. */
export const safeCallbackUrl = (value: string | null | undefined) => {
  if (!value || !value.startsWith("/admin") || value.startsWith("//")) return "/admin";
  if (value.startsWith("/admin/login")) return "/admin";
  return value;
};
