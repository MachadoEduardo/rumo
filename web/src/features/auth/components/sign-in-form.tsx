"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { TextField } from "@/shared/components/text-field";
import { isApiError } from "@/shared/lib/api-client";

import { useSignIn } from "../hooks/use-session-actions";
import { signInSchema, type SignInData } from "../schemas";
import { AuthCard } from "./auth-card";
import { dumoStateFor } from "./auth-form-status";
import { FormAlert } from "./form-alert";
import { InlineLink } from "./inline-link";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function SignInForm() {
  const signIn = useSignIn();
  const { register, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = formState;

  useEffect(() => {
    const email = new URLSearchParams(window.location.search).get("email");
    if (email) setValue("email", email);
  }, [setValue]);

  function onSubmit(data: SignInData) {
    signIn.mutate(data, {
      onError: (error) => {
        if (!isApiError(error, "invalid_credentials")) toast.error(error.message);
      },
    });
  }

  return (
    <AuthCard
      title="Entrar no Rumo"
      description="Use o email e a senha da sua conta."
      dumoState={dumoStateFor(signIn, "invalid_credentials")}
      footer={
        <>
          Ainda não tem conta?{" "}
          <InlineLink href="/cadastro" className="inline-flex min-h-11 items-center">
            Criar conta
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
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />

        {isApiError(signIn.error, "invalid_credentials") && (
          <FormAlert>{signIn.error.message}</FormAlert>
        )}

        <SubmitButton isPending={signIn.isPending || signIn.isSuccess} pendingLabel="Entrando...">
          Entrar
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
