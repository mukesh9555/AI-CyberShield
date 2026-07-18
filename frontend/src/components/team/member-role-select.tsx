"use client";

import { useState } from "react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useUpdateUser } from "@/hooks/use-users";
import { canChangeRole, ROLE_LABELS } from "@/lib/rbac";
import type { User, UserRole } from "@/types/auth";

const ALL_ROLES: UserRole[] = ["owner", "admin", "analyst", "viewer"];

interface MemberRoleSelectProps {
  currentUser: User;
  member: User;
}

export function MemberRoleSelect({ currentUser, member }: MemberRoleSelectProps) {
  const updateUser = useUpdateUser();
  const [error, setError] = useState<string | null>(null);

  const editable = ALL_ROLES.some((role) => canChangeRole(currentUser, member.role, role));

  if (!editable) {
    return <Badge variant="secondary">{ROLE_LABELS[member.role]}</Badge>;
  }

  const handleChange = async (nextRole: UserRole) => {
    if (nextRole === member.role) return;
    setError(null);
    try {
      await updateUser.mutateAsync({ userId: member.id, payload: { role: nextRole } });
    } catch {
      setError("Couldn't change role");
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <Select value={member.role} onValueChange={handleChange}>
        <SelectTrigger className="h-8 w-32 text-xs" aria-label={`Change role for ${member.full_name}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ALL_ROLES.filter((role) => role === member.role || canChangeRole(currentUser, member.role, role)).map(
            (role) => (
              <SelectItem key={role} value={role}>
                {ROLE_LABELS[role]}
              </SelectItem>
            )
          )}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
