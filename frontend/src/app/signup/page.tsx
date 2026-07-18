"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/form-error";
import { apiClient, tokenStore } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/api-errors";
import { signupSchema, type SignupFormValues } from "@/lib/validation/auth-schemas";
import { useAuth } from "@/hooks/use-auth";
import type { TokenResponse } from "@/types/auth";

export default function SignupPage() {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    try {
      // Maps to backend/app/api/v1/auth.py: POST /auth/signup
      // (OrganizationSignupRequest -> TokenResponse). Creates the Organization
      // and the submitting user as its OWNER in one call (see AuthService.signup_organization).
      const { data } = await apiClient.post<TokenResponse>("/auth/signup", values);
      tokenStore.setAccessToken(data.access_token);
      tokenStore.setRefreshToken(data.refresh_token);
      await refetchUser();
      router.push("/dashboard");
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Couldn't create your account. Please try again."));
    }
  };

  return (
    <AuthCard
      title="Create your organization"
      description="Set up your SOC workspace in under a minute."
      footer={
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError>{serverError ?? undefined}</FormError>

        <div className="space-y-2">
          <Label htmlFor="organization_name">Organization name</Label>
          <Input
            id="organization_name"
            autoComplete="organization"
            invalid={Boolean(errors.organization_name)}
            aria-describedby={errors.organization_name ? "org-name-error" : undefined}
            {...register("organization_name")}
          />
          {errors.organization_name && (
            <FormError id="org-name-error">{errors.organization_name.message}</FormError>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="full_name">Your name</Label>
          <Input
            id="full_name"
            autoComplete="name"
            invalid={Boolean(errors.full_name)}
            aria-describedby={errors.full_name ? "full-name-error" : undefined}
            {...register("full_name")}
          />
          {errors.full_name && <FormError id="full-name-error">{errors.full_name.message}</FormError>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...register("email")}
          />
          {errors.email && <FormError id="email-error">{errors.email.message}</FormError>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            {...register("password")}
          />
          {errors.password ? (
            <FormError id="password-error">{errors.password.message}</FormError>
          ) : (
            <p id="password-hint" className="text-xs text-muted-foreground">
              At least 10 characters, with one uppercase letter and one digit.
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Create organization
        </Button>
      </form>
    </AuthCard>
  );
}
