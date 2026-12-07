"use server";

import { executeExpressAction } from "./expressAction";

export async function submitAdmissionAction(formPayload) {
  return executeExpressAction({
    url: "/api/admissions",
    method: "POST",
    body: formPayload,
    revalidatePaths: ["/dashboard/admin/admission", "/dashboard/admin"],
  });
}

export async function updateAdmissionStatusAction(id, status) {
  return executeExpressAction({
    url: `/api/admissions/${encodeURIComponent(id)}`,
    method: "PATCH",
    body: { status },
    revalidatePaths: [
      "/dashboard/admin/admission",
      "/dashboard/admin/students-management",
      "/dashboard/admin",
    ],
  });
}

export async function deleteAdmissionAction(id) {
  return executeExpressAction({
    url: `/api/admissions/${encodeURIComponent(id)}`,
    method: "DELETE",
    revalidatePaths: ["/dashboard/admin/admission", "/dashboard/admin"],
  });
}

export async function updateAdmissionSettingsAction(settingsPayload) {
  return executeExpressAction({
    url: "/api/admission-settings",
    method: "PUT",
    body: settingsPayload,
    revalidatePaths: ["/admission", "/admission/form", "/dashboard/admin/admission"],
  });
}
