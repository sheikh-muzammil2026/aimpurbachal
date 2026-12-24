import { createAuthClient } from "better-auth/react";

const resolvedBaseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.BETTER_AUTH_URL ||
      "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL: resolvedBaseURL,
  fetchOptions: {
    credentials: "include",
  },
  sessionOptions: {
    refetchOnWindowFocus: true,
    refetchWhenOffline: false,
  },
});

export const { signIn, signUp, useSession } = authClient;
