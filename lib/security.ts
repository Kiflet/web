export interface SecurityOptions {
  // React's development build evaluates strings for its error overlays.
  development?: boolean;
  // Where the maps' tiles come from: the map library fetches them.
  tiles: string;
}

// The headers of every page (docs/architecture.md, section 12).
export function securityHeaders(nonce: string, { development, tiles }: SecurityOptions) {
  // The platform's own are a path here.
  const elsewhere = tiles.startsWith("/") ? undefined : new URL(tiles).origin;
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    [
      "connect-src 'self'",
      ...(elsewhere ? [elsewhere] : []),
      ...(development ? ["ws:"] : []),
    ].join(" "),
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ];
  return {
    "Content-Security-Policy": policy.join("; "),
    "Permissions-Policy": "camera=(), geolocation=(self), microphone=(), payment=()",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}
