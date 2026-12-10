import { LandingMotion } from "./components/landing-motion";
import { DemonstrationSection } from "./sections/demonstration-section";
import { DifferentiatorsSection } from "./sections/differentiators-section";
import { FinalCtaSection } from "./sections/final-cta-section";
import { FooterSection } from "./sections/footer-section";
import { HeaderSection } from "./sections/header-section";
import { HeroSection } from "./sections/hero-section";
import { HowItWorksSection } from "./sections/how-it-works-section";
import { ProblemSection } from "./sections/problem-section";

export function LandingPage() {
  return (
    <LandingMotion>
      <HeaderSection />
      <main id="conteudo" className="flex-1">
        <HeroSection />
        <ProblemSection />
        <HowItWorksSection />
        <DemonstrationSection />
        <DifferentiatorsSection />
        <FinalCtaSection />
      </main>
      <FooterSection />
    </LandingMotion>
  );
}
