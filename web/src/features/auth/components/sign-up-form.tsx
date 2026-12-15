"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { TextField } from "@/shared/components/text-field";
import { isApiError } from "@/shared/lib/api-client";

import { useSignUp } from "../hooks/use-session-actions";
import { PASSWORD_MIN_LENGTH, signUpSchema, type SignUpData } from "../schemas";
import { AuthCard } from "./auth-card";
import { dumoStateFor } from "./auth-form-status";
import { InlineLink } from "./inline-link";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

function EmailTakenMessage({ email }: { email: string }) {
  return (
    <>
      Já existe uma conta com este email.{" "}
      <InlineLink href={`/entrar?email=${encodeURIComponent(email)}`}>
        Entrar com este email
      </InlineLink>
    </>
  );
}

export function SignUpForm() {
  const signUp = useSignUp();
  const { register, handleSubmit, setError, getValues, formState } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors } = formState;

  function onSubmit(data: SignUpData) {
    signUp.mutate(data, {
      onError: (error) => {
        if (isApiError(error, "email_taken")) {
          setError("email", { type: "server" }, { shouldFocus: true });
          return;
        }
        toast.error(error.message);
      },
    });
  }

  const emailError =
    errors.email?.type === "server" ? (
      <EmailTakenMessage email={getValues("email")} />
    ) : (
      errors.email?.message
    );

  return (
    <AuthCard
      title="Crie sua conta"
      description="Com a conta você guarda seus currículos e acompanha cada análise."
      dumoState={dumoStateFor(signUp, "email_taken")}
      footer={
        <>
          Já tem conta?{" "}
          <InlineLink href="/entrar" className="inline-flex min-h-11 items-center">
            Entrar
          </InlineLink>
        </>
      }
    >
      {/* POST keeps the password out of the URL if the form is sent before React loads. */}
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
      >
        <TextField
          label="Nome"
          autoComplete="name"
          error={errors.name?.message}
          {...register("name")}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={emailError}
          {...register("email")}
        />
        <PasswordField
          label="Senha"
          autoComplete="new-password"
          hint={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres.`}
          error={errors.password?.message}
          {...register("password")}
        />

        <SubmitButton
          isPending={signUp.isPending || signUp.isSuccess}
          pendingLabel="Criando conta..."
        >
          Criar conta
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
