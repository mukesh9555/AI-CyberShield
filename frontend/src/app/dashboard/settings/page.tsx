"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CheckCircle2 } from "lucide-react";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/form-error";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { useOrganization, useUpdateOrganization } from "@/hooks/use-organization";
import { useAuth } from "@/hooks/use-auth";
import { canRenameOrganization } from "@/lib/rbac";
import { getApiErrorMessage } from "@/lib/api-errors";
import { organizationNameSchema, type OrganizationNameFormValues } from "@/lib/validation/user-schemas";

export default function SettingsPage() {
  const { user: currentUser } = useAuth();
  const { data: organization, isLoading, isError, refetch } = useOrganization();
  const updateOrganization = useUpdateOrganization();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameSchema),
  });

  useEffect(() => {
    if (organization) reset({ name: organization.name });
  }, [organization, reset]);

  if (isLoading || !currentUser) {
    return <LoadingState label="Loading organization settings..." />;
  }

  if (isError || !organization) {
    return <ErrorState title="Couldn't load organization settings" onRetry={() => refetch()} />;
  }

  const canEdit = canRenameOrganization(currentUser);

  const onSubmit = async (values: OrganizationNameFormValues) => {
    setServerError(null);
    setSaved(false);
    try {
      await updateOrganization.mutateAsync(values);
      setSaved(true);
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Couldn't update the organization."));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your organization&apos;s profile.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization profile</CardTitle>
          <CardDescription>
            {canEdit ? "Update your organization's display name." : "Only an owner can rename the organization."}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            <FormError>{serverError ?? undefined}</FormError>

            <div className="space-y-2">
              <Label htmlFor="org-name">Organization name</Label>
              <Input
                id="org-name"
                disabled={!canEdit}
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && <FormError>{errors.name.message}</FormError>}
            </div>

            <div className="space-y-2">
              <Label>Organization URL slug</Label>
              <Input value={organization.slug} disabled readOnly />
              <p className="text-xs text-muted-foreground">
                Assigned automatically at creation and can&apos;t be changed yet.
              </p>
            </div>
          </CardContent>
          {canEdit && (
            <CardFooter className="gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Save changes
              </Button>
              {saved && !isSubmitting && (
                <span className="flex items-center gap-1 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Saved
                </span>
              )}
            </CardFooter>
          )}
        </form>
      </Card>
    </div>
  );
}
