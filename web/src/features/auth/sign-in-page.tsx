import { SignedOutNotice } from "./components/signed-out-notice";
import { AuthLayout } from "./components/auth-layout";
import { SignInForm } from "./components/sign-in-form";

export function SignInPage() {
  return (
    <AuthLayout>
      <SignedOutNotice tone="info" />
      <SignInForm />
    </AuthLayout>
  );
}
