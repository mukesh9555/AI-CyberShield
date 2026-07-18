import { apiClient } from "@/lib/api-client";
import type { Organization, OrganizationUpdateRequest } from "@/types/organization";

// Maps to backend/app/api/v1/organizations.py

export async function getMyOrganization(): Promise<Organization> {
  const { data } = await apiClient.get<Organization>("/organizations/me");
  return data;
}

export async function updateMyOrganization(payload: OrganizationUpdateRequest): Promise<Organization> {
  const { data } = await apiClient.patch<Organization>("/organizations/me", payload);
  return data;
}
