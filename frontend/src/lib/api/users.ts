import { apiClient } from "@/lib/api-client";
import type { User } from "@/types/auth";
import type { UserCreateRequest, UserListResponse, UserUpdateRequest } from "@/types/organization";

// Maps to backend/app/api/v1/users.py — all queries are org-scoped
// server-side via the caller's JWT, so no organization_id param is needed here.

export async function listUsers(page = 1, pageSize = 20): Promise<UserListResponse> {
  const { data } = await apiClient.get<UserListResponse>("/users", {
    params: { page, page_size: pageSize },
  });
  return data;
}

export async function getUser(userId: string): Promise<User> {
  const { data } = await apiClient.get<User>(`/users/${userId}`);
  return data;
}

export async function createUser(payload: UserCreateRequest): Promise<User> {
  const { data } = await apiClient.post<User>("/users", payload);
  return data;
}

export async function updateUser(userId: string, payload: UserUpdateRequest): Promise<User> {
  const { data } = await apiClient.patch<User>(`/users/${userId}`, payload);
  return data;
}

export async function deactivateUser(userId: string): Promise<User> {
  const { data } = await apiClient.delete<User>(`/users/${userId}`);
  return data;
}
