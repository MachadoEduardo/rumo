import { SignedOutNotice } from "@/features/auth/components/signed-out-notice";
import { LandingPage } from "@/features/landing/landing-page";

export default function HomePage() {
  return (
    <>
      <SignedOutNotice />
      <LandingPage />
    </>
  );
}
