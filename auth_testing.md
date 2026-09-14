# Auth Testing Playbook

## Admin Login
- Email: `admin@yourclinic.com`
- Password: `Admin@Clinic2026!`

## Test Steps
1. Send POST to `/api/auth/login` with admin credentials.
2. Confirm access_token or session cookie received.
3. Access protected admin endpoints `/api/admin/appointments`, `/api/admin/schedule`, `/api/admin/enquiries`.
4. Verify non-authenticated requests to `/api/admin/*` return 401 Unauthorized.
