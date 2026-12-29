import { FreshVisit } from "@/shared/components/fresh-visit";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { AuthLayout } from "./components/auth-layout";
import { DemoEntryCard } from "./components/demo-entry-card";
import { SignUpForm } from "./components/sign-up-form";

export function SignUpPage() {
  return (
    <AuthLayout>
      {IS_DEMO_MODE ? (
        <FreshVisit>
          <DemoEntryCard />
        </FreshVisit>
      ) : (
        <SignUpForm />
      )}
    </AuthLayout>
  );
}
