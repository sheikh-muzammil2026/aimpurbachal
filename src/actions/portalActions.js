"use server";

import { executeExpressAction } from "./expressAction";

export async function forgotPasswordAction(email) {
  const { ok, status, payload } = await executeExpressAction({
    url: "/api/auth/forgot-password",
    method: "POST",
    body: { email },
  });
  return { ok, status, ...payload };
}

export async function resetPasswordAction({ token, newPassword }) {
  const { ok, status, payload } = await executeExpressAction({
    url: "/api/auth/reset-password",
    method: "POST",
    body: { token, newPassword },
  });
  return { ok, status, ...payload };
}

export async function verifyEmailUpdateAction(token) {
  const { ok, status, payload } = await executeExpressAction({
    url: "/api/user/verify-update",
    method: "POST",
    body: { token },
    revalidatePaths: ["/dashboard/profile-settings"],
  });
  return { ok, status, ...payload };
}

export async function submitParentFeedbackAction(feedbackPayload) {
  return executeExpressAction({
    url: "/api/parent-feedback",
    method: "POST",
    body: feedbackPayload,
    revalidatePaths: ["/parent-feedback", "/dashboard/admin/parent-management"],
  });
}

export async function deleteParentFeedbackAction(id) {
  return executeExpressAction({
    url: `/api/parent-feedback/${encodeURIComponent(id)}`,
    method: "DELETE",
    revalidatePaths: ["/dashboard/admin/parent-management"],
  });
}
