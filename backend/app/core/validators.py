"""
Shared password complexity validation for use by NEW schemas.

Note: schemas/auth.py has its own inline copy of this same logic
(OrganizationSignupRequest.password_complexity). It is intentionally left
untouched here rather than refactored to import this helper, per the
project's "don't modify completed modules without justification" rule.
If auth.py's signup flow needs to change for an unrelated reason in a
future sprint, consider consolidating onto this helper at that time.
"""


def validate_password_complexity(password: str) -> str:
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 bytes")
    if not any(c.isupper() for c in password):
        raise ValueError("Password must contain at least one uppercase letter")
    if not any(c.isdigit() for c in password):
        raise ValueError("Password must contain at least one digit")
    return password
