import type { MetadataRoute } from "next";

import { siteUrl } from "@/shared/lib/site-url";

// Pages behind login stay crawlable: a blocked page never has its noindex read.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
