import { jwtDecode } from "jwt-decode";

// Role-based access for the Pre-Design module.
//   super admin -> view, print, edit, delete
//   admin       -> view, print
// The role comes from localStorage.userData.role (set at login), falling back to the JWT.
// If your super admin role has a different name, add it here (lower-case, no spaces).
const SUPER_ROLES = ["superadmin"];

const readRole = () => {
  try {
    const u = JSON.parse(localStorage.getItem("userData") || "{}");
    if (u?.role) return u.role;
  } catch {
    /* ignore bad JSON */
  }
  try {
    const token = localStorage.getItem("token");
    if (token) return jwtDecode(token)?.role || "";
  } catch {
    /* ignore bad token */
  }
  return "";
};

const normalise = (r) => String(r || "").toLowerCase().replace(/[\s_-]/g, "");

export const usePdPermissions = () => {
  const isSuperAdmin = SUPER_ROLES.includes(normalise(readRole()));
  return { isSuperAdmin, canManage: isSuperAdmin };
};