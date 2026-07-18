"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { CreateUserDialog } from "@/components/team/create-user-dialog";
import { MemberRoleSelect } from "@/components/team/member-role-select";
import { DeactivateUserDialog } from "@/components/team/deactivate-user-dialog";
import { useUsers } from "@/hooks/use-users";
import { useAuth } from "@/hooks/use-auth";
import { canDeactivate, canManageUsers } from "@/lib/rbac";
import { Users } from "lucide-react";

function initialsFor(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const { data, isLoading, isError, refetch } = useUsers();

  if (isLoading || !currentUser) {
    return <LoadingState label="Loading your team..." />;
  }

  if (isError || !data) {
    return <ErrorState title="Couldn't load your team" onRetry={() => refetch()} />;
  }

  const canManage = canManageUsers(currentUser);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
          <p className="text-sm text-muted-foreground">
            {data.total} {data.total === 1 ? "member" : "members"} in your organization.
          </p>
        </div>
        {canManage && <CreateUserDialog canAssignOwnerRole={currentUser.role === "owner"} />}
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members yet"
          description="Add your first team member to get started."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canManage && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {data.items.map((member) => (
                  <tr key={member.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>{initialsFor(member.full_name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {member.full_name}
                            {member.id === currentUser.id && (
                              <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <MemberRoleSelect currentUser={currentUser} member={member} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={member.is_active ? "success" : "secondary"}>
                        {member.is_active ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        {member.is_active && canDeactivate(currentUser, member) && (
                          <DeactivateUserDialog member={member} />
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
