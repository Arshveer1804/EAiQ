/**
 * Only allow same-site relative paths as a post-login destination.
 * Rejects absolute URLs, protocol-relative ("//evil.com"), backslash tricks
 * and "javascript:" style values, which would otherwise be an open redirect.
 */
export function safeRedirect(value: string | null | undefined, fallback = "/"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
