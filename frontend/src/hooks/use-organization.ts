import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyOrganization, updateMyOrganization } from "@/lib/api/organizations";
import type { OrganizationUpdateRequest } from "@/types/organization";

export const organizationKeys = {
  me: ["organization", "me"] as const,
};

export function useOrganization() {
  return useQuery({
    queryKey: organizationKeys.me,
    queryFn: getMyOrganization,
  });
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrganizationUpdateRequest) => updateMyOrganization(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationKeys.me, updated);
    },
  });
}
