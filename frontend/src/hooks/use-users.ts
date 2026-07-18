import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createUser, deactivateUser, listUsers, updateUser } from "@/lib/api/users";
import type { UserCreateRequest, UserUpdateRequest } from "@/types/organization";

export const userKeys = {
  all: ["users"] as const,
  list: (page: number, pageSize: number) => ["users", "list", page, pageSize] as const,
};

export function useUsers(page = 1, pageSize = 20) {
  return useQuery({
    queryKey: userKeys.list(page, pageSize),
    queryFn: () => listUsers(page, pageSize),
  });
}

function useInvalidateUsers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: userKeys.all });
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (payload: UserCreateRequest) => createUser(payload),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UserUpdateRequest }) =>
      updateUser(userId, payload),
    onSuccess: () => invalidate(),
  });
}

export function useDeactivateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (userId: string) => deactivateUser(userId),
    onSuccess: () => invalidate(),
  });
}
