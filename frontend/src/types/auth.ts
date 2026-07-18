/**
 * These types mirror backend/app/schemas/auth.py field-for-field.
 * If the backend schema changes, update here in the same PR — this is the
 * single point of contract drift risk between the two codebases.
 */

// Mirrors app.models.user.UserRole
export type UserRole = "owner" | "admin" | "analyst" | "viewer";

// Mirrors UserResponse
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  organization_id: string;
  is_active: boolean;
}

// Mirrors TokenResponse
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
}

// Mirrors OrganizationSignupRequest
export interface OrganizationSignupRequest {
  organization_name: string;
  full_name: string;
  email: string;
  password: string;
}

// Mirrors LoginRequest
export interface LoginRequest {
  email: string;
  password: string;
}

// Mirrors RefreshRequest
export interface RefreshRequest {
  refresh_token: string;
}

// Mirrors FastAPI's default validation error shape (HTTPException + Pydantic 422s)
export interface ApiErrorDetail {
  detail:
    | string
    | Array<{ loc: (string | number)[]; msg: string; type: string }>;
}
