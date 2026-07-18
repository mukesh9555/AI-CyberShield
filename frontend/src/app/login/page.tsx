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
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth-schemas";
import { useAuth } from "@/hooks/use-auth";
import type { TokenResponse } from "@/types/auth";

export default function LoginPage() {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      // Maps to backend/app/api/v1/auth.py: POST /auth/login (LoginRequest -> TokenResponse)
      const { data } = await apiClient.post<TokenResponse>("/auth/login", values);
      tokenStore.setAccessToken(data.access_token);
      tokenStore.setRefreshToken(data.refresh_token);
      await refetchUser();
      router.push("/dashboard");
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Invalid email or password."));
    }
  };

  return (
    <AuthCard
      title="Sign in"
      description="Enter your credentials to access your SOC dashboard."
      footer={
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an organization yet?{" "}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Create one
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormError>{serverError ?? undefined}</FormError>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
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
            autoComplete="current-password"
            invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
          {errors.password && <FormError id="password-error">{errors.password.message}</FormError>}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
