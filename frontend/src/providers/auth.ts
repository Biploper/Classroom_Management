import type { AuthProvider } from "@refinedev/core";
import { AUTH_URL, assetUrl } from "@/lib/api";

export type Role = "student" | "teacher";

const request = async (path: string, init?: RequestInit) => {
  const res = await fetch(`${AUTH_URL}${path}`, {
    ...init,
    credentials: "include", // sends/receives the httpOnly cookie
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  return { res, body };
};

const homeFor = (role: Role) => (role === "teacher" ? "/teacher" : "/student");

// Turns the backend's { message, errors: { field: [..] } } into one readable string
const errorMessage = (body: any, fallback: string) => {
  const first = body?.errors && Object.values(body.errors).flat()[0];
  return (first as string) ?? body?.message ?? fallback;
};

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    try {
      const { res, body } = await request("/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        return { success: false, error: { name: "Login failed", message: errorMessage(body, "Invalid email or password") } };
      }
      return { success: true, redirectTo: homeFor(body.user.role) };
    } catch {
      return { success: false, error: { name: "Network error", message: "Cannot reach the server" } };
    }
  },

  register: async (params) => {
    try {
      const { res, body } = await request("/signup", {
        method: "POST",
        body: JSON.stringify(params),
      });
      if (!res.ok) {
        return { success: false, error: { name: "Signup failed", message: errorMessage(body, "Could not create account") } };
      }
      return { success: true, redirectTo: homeFor(body.user.role) };
    } catch {
      return { success: false, error: { name: "Network error", message: "Cannot reach the server" } };
    }
  },

  logout: async () => {
    await request("/logout", { method: "POST" }).catch(() => {});
    return { success: true, redirectTo: "/login" };
  },

  check: async () => {
    try {
      const { res } = await request("/me");
      if (res.ok) return { authenticated: true };
    } catch {}
    return { authenticated: false, logout: true, redirectTo: "/login" };
  },

 getIdentity: async () => {
  const { res, body } = await request("/me");
  if (!res.ok) return null;
  return {
    ...body.user,
    avatar: assetUrl(body.user.avatarUrl), // what Refine's UserAvatar reads
    profile: body.profile,
  };
},

  getPermissions: async () => {
    const { res, body } = await request("/me");
    return res.ok ? (body.user.role as Role) : null;
  },

  onError: async (error) => {
    if (error?.statusCode === 401) return { logout: true, redirectTo: "/login" };
    return { error };
  },
};