import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getMongoClient } from "@/lib/db/mongo";
import { serverEnv, getDbNameFromUri } from "@/lib/env";
import type { UserRole, UserStatus } from "@/types/tax";

const client = getMongoClient();
const db = client.db(getDbNameFromUri(serverEnv.MONGODB_URI));

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  secret: serverEnv.BETTER_AUTH_SECRET,
  baseURL: serverEnv.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    async sendResetPassword({ user, url }) {
      // Dev fallback: log link server-side. Wire Resend/SMTP here for production.
      console.info(`[TaxBD Auth] Password reset requested for ${user.email}: ${url}`);
    },
  },
  emailVerification: {
    sendOnSignUp: false,
    async sendVerificationEmail({ user, url }) {
      console.info(`[TaxBD Auth] Email verification link for ${user.email}: ${url}`);
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      tin: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      category: {
        type: "string",
        required: false,
        defaultValue: "general",
      },
      residency: {
        type: "string",
        required: false,
        defaultValue: "resident",
      },
      location: {
        type: "string",
        required: false,
        defaultValue: "dhakaChattogram",
      },
      theme: {
        type: "string",
        required: false,
        defaultValue: "system",
      },
      language: {
        type: "string",
        required: false,
        defaultValue: "en",
      },
      emailNotifications: {
        type: "boolean",
        required: false,
        defaultValue: true,
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  plugins: [nextCookies()],
});

export interface AppSessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: UserRole;
  status: UserStatus;
  phone?: string;
  tin?: string;
  category?: string;
  residency?: string;
  location?: string;
  theme?: string;
  language?: string;
  emailNotifications?: boolean;
}

export async function getSession() {
  try {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session?.user) return null;
    const rawUser = session.user as unknown as AppSessionUser;
    if (rawUser.status === "suspended" || rawUser.status === "deleted") {
      return null;
    }
    return {
      session: session.session,
      user: {
        ...rawUser,
        role: (rawUser.role === "super_admin" ? "super_admin" : "user") as UserRole,
        status: (rawUser.status || "active") as UserStatus,
      },
    };
  } catch {
    return null;
  }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.user.role !== "super_admin") {
    redirect("/dashboard");
  }
  return session;
}
