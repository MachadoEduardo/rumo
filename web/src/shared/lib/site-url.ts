// A production build without the address fails, so nothing is published pointing to localhost.
function readSiteUrl(): URL {
  const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, NODE_ENV } = process.env;
  if (SITE_URL) return new URL(SITE_URL);
  if (VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${VERCEL_PROJECT_PRODUCTION_URL}`);
  if (NODE_ENV !== "production") return new URL("http://localhost:3000");
  throw new Error("SITE_URL is missing: set the public address of the site, at build and at run.");
}

export const siteUrl = readSiteUrl();
