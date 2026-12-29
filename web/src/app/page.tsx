import type { Metadata } from "next";

import { SignedOutNotice } from "@/features/auth/components/signed-out-notice";
import { LandingPage } from "@/features/landing/landing-page";
import { WakeServer } from "@/shared/components/wake-server";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { publicPageMetadata } from "@/shared/lib/page-metadata";
import { siteUrl } from "@/shared/lib/site-url";

export const metadata: Metadata = publicPageMetadata({
  path: "/",
  title: "Compare seu currículo com a vaga | Rumo",
  description: IS_DEMO_MODE
    ? "Abra a demonstração com currículo e vaga fictícios. Veja a compatibilidade, o trecho que comprova cada requisito e o que está faltando."
    : "Envie seu currículo e a descrição da vaga. Veja a compatibilidade, o trecho do currículo que comprova cada requisito e o que está faltando.",
});

// Tells search engines which name to show for the site.
const websiteJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Rumo",
  url: siteUrl.href,
});

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: websiteJsonLd }} />
      <SignedOutNotice />
      {IS_DEMO_MODE && <WakeServer />}
      <LandingPage />
    </>
  );
}
