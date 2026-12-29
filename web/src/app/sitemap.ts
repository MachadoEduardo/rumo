import type { MetadataRoute } from "next";

import { siteUrl } from "@/shared/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/cadastro"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
