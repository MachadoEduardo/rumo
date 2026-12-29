import { FreshVisit } from "@/shared/components/fresh-visit";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { DemoEntryCard } from "./components/demo-entry-card";
import { SignedOutNotice } from "./components/signed-out-notice";
import { AuthLayout } from "./components/auth-layout";
import { SignInForm } from "./components/sign-in-form";

export function SignInPage() {
  return (
    <AuthLayout>
      <SignedOutNotice tone="info" />
      {IS_DEMO_MODE ? (
        <FreshVisit>
          <DemoEntryCard />
        </FreshVisit>
      ) : (
        <SignInForm />
      )}
    </AuthLayout>
  );
}
