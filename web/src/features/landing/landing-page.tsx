import { HeaderSection } from "./sections/header-section";
import { HeroSection } from "./sections/hero-section";
import { ProblemSection } from "./sections/problem-section";

export function LandingPage() {
  return (
    <>
      <HeaderSection />
      <main id="conteudo" className="flex-1">
        <HeroSection />
        <ProblemSection />
      </main>
    </>
  );
}
