// Browser-enforced network isolation for demo documents, in addition to the
// independent entry graph. No credentials or operational clients are mounted.
export const demoContentSecurityPolicy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'; media-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'";
export const isDemoPath = (path: string) => /^\/demo(?:\/|$)/i.test(path);
