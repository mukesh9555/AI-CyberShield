"use client";

import { useState } from "react";
import { Loader2, UserX } from "lucide-react";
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
import { FormError } from "@/components/ui/form-error";
import { useDeactivateUser } from "@/hooks/use-users";
import { getApiErrorMessage } from "@/lib/api-errors";
import type { User } from "@/types/auth";

export function DeactivateUserDialog({ member }: { member: User }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deactivateUser = useDeactivateUser();

  const handleConfirm = async () => {
    setError(null);
    try {
      await deactivateUser.mutateAsync(member.id);
      setOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Couldn't deactivate this user."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Deactivate ${member.full_name}`}>
          <UserX className="h-4 w-4 text-destructive" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate {member.full_name}?</DialogTitle>
          <DialogDescription>
            They&apos;ll immediately lose access and won&apos;t be able to sign in. This can be
            reversed later by reactivating their account.
          </DialogDescription>
        </DialogHeader>
        <FormError>{error ?? undefined}</FormError>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={deactivateUser.isPending}>
            {deactivateUser.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Deactivate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
