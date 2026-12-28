/**
 * Local demo Admin authentication & session persistence for Workora.
 * NOTE: Client-side demo auth only — replace with a real backend API / SSO
 * before deploying to production.
 */

export const ADMIN_STORAGE_KEYS = {
  SESSION: "workora_admin_session_v1",
  UPLOADS: "workora_admin_uploads_v1",
};

export const DEMO_ADMIN_ACCOUNT = {
  email: "admin@costaffglobal.com",
  password: "admin123",
  name: "Costaff Admin",
  role: "HR & Operations Admin",
};

export function authenticateAdmin(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const matchesEmail = normalizedEmail === DEMO_ADMIN_ACCOUNT.email;
  const matchesPass = String(password || "") === DEMO_ADMIN_ACCOUNT.password;

  if (!matchesEmail || !matchesPass) {
    return {
      ok: false,
      error: "Invalid admin email or password.",
    };
  }

  return {
    ok: true,
    session: {
      email: DEMO_ADMIN_ACCOUNT.email,
      name: DEMO_ADMIN_ACCOUNT.name,
      role: DEMO_ADMIN_ACCOUNT.role,
      signedInAt: new Date().toISOString(),
    },
  };
}
