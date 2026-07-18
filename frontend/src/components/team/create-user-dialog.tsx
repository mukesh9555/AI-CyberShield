"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/form-error";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useCreateUser } from "@/hooks/use-users";
import { getApiErrorMessage } from "@/lib/api-errors";
import { createUserSchema, type CreateUserFormValues } from "@/lib/validation/user-schemas";
import { ROLE_LABELS } from "@/lib/rbac";
import type { UserRole } from "@/types/auth";

interface CreateUserDialogProps {
  /** Restricts the role dropdown — an admin (not owner) shouldn't even be
   * offered "Owner", matching the backend's enforcement. */
  canAssignOwnerRole: boolean;
}

const ASSIGNABLE_ROLES: UserRole[] = ["admin", "analyst", "viewer"];

export function CreateUserDialog({ canAssignOwnerRole }: CreateUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const createUser = useCreateUser();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: "analyst" },
  });

  const roleOptions = canAssignOwnerRole ? (["owner", ...ASSIGNABLE_ROLES] as UserRole[]) : ASSIGNABLE_ROLES;

  const onSubmit = async (values: CreateUserFormValues) => {
    setServerError(null);
    try {
      await createUser.mutateAsync(values);
      reset();
      setOpen(false);
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Couldn't create the user."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add team member</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a team member</DialogTitle>
          <DialogDescription>
            This creates the account directly. There&apos;s no invite email yet — you&apos;ll need to
            share the password with them yourself.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormError>{serverError ?? undefined}</FormError>

          <div className="space-y-2">
            <Label htmlFor="new-user-full-name">Full name</Label>
            <Input
              id="new-user-full-name"
              invalid={Boolean(errors.full_name)}
              {...register("full_name")}
            />
            {errors.full_name && <FormError>{errors.full_name.message}</FormError>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-user-email">Email</Label>
            <Input
              id="new-user-email"
              type="email"
              invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && <FormError>{errors.email.message}</FormError>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-user-password">Initial password</Label>
            <Input
              id="new-user-password"
              type="password"
              invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password ? (
              <FormError>{errors.password.message}</FormError>
            ) : (
              <p className="text-xs text-muted-foreground">
                At least 10 characters, with one uppercase letter and one digit.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-user-role">Role</Label>
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="new-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Create account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
