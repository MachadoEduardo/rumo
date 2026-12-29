import type { Metadata } from "next";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };
export const SHARE_IMAGE_ALT =
  "Rumo: veja o quanto seu currículo atende à vaga, requisito por requisito";

type PublicPage = {
  path: string;
  title: string;
  description: string;
};

export function publicPageMetadata({ path, title, description }: PublicPage): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Rumo",
      url: path,
      title,
      description,
      // A page's openGraph replaces the inherited one, image included.
      images: { url: "/opengraph-image", alt: SHARE_IMAGE_ALT, ...SHARE_IMAGE_SIZE },
    },
    twitter: { card: "summary_large_image" },
  };
}
