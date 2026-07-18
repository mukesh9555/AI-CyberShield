import type { User, UserRole } from "@/types/auth";

// Mirrors backend/app/schemas/organization.py: OrganizationResponse
export interface Organization {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

// Mirrors OrganizationUpdateRequest
export interface OrganizationUpdateRequest {
  name: string;
}

// Mirrors backend/app/schemas/user.py: UserCreateRequest
// NOTE (matches backend comment): no invite/email system yet — the admin
// sets this password directly and must relay it out-of-band.
export interface UserCreateRequest {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
}

// Mirrors UserUpdateRequest — all fields optional, PATCH semantics
export interface UserUpdateRequest {
  full_name?: string;
  role?: UserRole;
  is_active?: boolean;
}

// Mirrors UserListResponse
export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
}
