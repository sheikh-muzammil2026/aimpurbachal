import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import siteConfig from "@/config/siteConfig";

const dbName = process.env.MONGODB_DB_NAME || siteConfig.dbName;
const uri =
  process.env.MONGODB_URI || `mongodb://127.0.0.1:27017/${dbName}`;

const options = {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  minPoolSize: 1,
};

function isClientClosed(client) {
  if (!client) return true;
  if (client.s?.hasBeenClosed) return true;
  if (
    client.topology &&
    (client.topology.isClosed?.() || client.topology.s?.state === "closed")
  ) {
    return true;
  }
  return false;
}

function getMongoClient() {
  if (isClientClosed(global._betterAuthMongoClient)) {
    global._betterAuthMongoClient = new MongoClient(uri, options);
  }
  return global._betterAuthMongoClient;
}

const clientProxy = new Proxy({}, {
  get(target, prop, receiver) {
    const client = getMongoClient();
    const val = Reflect.get(client, prop, receiver);
    return typeof val === "function" ? val.bind(client) : val;
  },
});

const dbProxy = new Proxy({}, {
  get(target, prop, receiver) {
    const client = getMongoClient();
    const db = client.db(dbName);
    const val = Reflect.get(db, prop, receiver);
    return typeof val === "function" ? val.bind(db) : val;
  },
});

const isReplicaSet =
  uri.includes("replicaSet") || uri.includes("mongodb+srv");

const envTrustedOrigins = String(process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

const trustedOriginsList = Array.from(
  new Set(
    [
      ...(siteConfig.auth?.trustedOrigins || []),
      siteConfig.contacts?.website,
      siteConfig.seo?.siteUrl,
      ...envTrustedOrigins,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
    ]
      .map((u) => String(u || "").trim().replace(/\/+$/, ""))
      .filter(Boolean),
  ),
);

/**
 * Deletes a Better Auth session document directly from MongoDB `session` collection
 * so an invalidated session can never be re-used even if a stale cookie lingers.
 */
export async function invalidateSessionByToken(rawCookieValue) {
  const val = String(rawCookieValue || "").trim();
  if (!val) return 0;
  const decoded = (() => {
    try {
      return decodeURIComponent(val);
    } catch {
      return val;
    }
  })();
  const unsignedToken = decoded.split(".")[0];
  const candidates = Array.from(new Set([val, decoded, unsignedToken].filter(Boolean)));
  if (candidates.length === 0) return 0;

  try {
    const db = getMongoClient().db(dbName);
    const res = await db
      .collection("session")
      .deleteMany({ token: { $in: candidates } });
    return res?.deletedCount || 0;
  } catch (err) {
    console.error("MongoDB session invalidation warning:", err?.message || err);
    return 0;
  }
}

export const auth = betterAuth({
  database: mongodbAdapter(dbProxy, {
    client: clientProxy,
    transaction: isReplicaSet,
  }),
  secret:
    process.env.BETTER_AUTH_SECRET ||
    "build-time-secret-placeholder-minimum-32-characters-long",
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000",
  trustedOrigins: trustedOriginsList,
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    minPasswordLength: 4, // Allows 4-digit default Student ID initial passwords (e.g. 0401); user password-change enforces >= 6 chars
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5-minute signed cookie cache to avoid redundant MongoDB lookups per navigation
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "student",
      },
      permissions: {
        type: "string[]",
        defaultValue: [],
        required: false,
      },
      status: {
        type: "string",
        defaultValue: "active",
        required: false,
      },
      isBanned: {
        type: "boolean",
        defaultValue: false,
        required: false,
      },
      studentId: {
        type: "string",
        defaultValue: "",
        required: false,
      },
      studentMongoId: {
        type: "string",
        defaultValue: "",
        required: false,
      },
      linkedStudentIds: {
        type: "string[]",
        defaultValue: [],
        required: false,
      },
      mustChangePassword: {
        type: "boolean",
        defaultValue: false,
        required: false,
      },
    },
  },
});
