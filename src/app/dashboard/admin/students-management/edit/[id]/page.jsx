import StudentAdmissionEditor from "@/components/dashboard/shared/admission/StudentAdmissionEditor";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function EditStudentPage({ params }) {
  const { id } = await params;
  const user = await getServerAuthUser();

  const initialRecord = id
    ? await expressGet(`/api/students/edit/${encodeURIComponent(id)}`, {
        user,
        cache: "no-store",
        fallback: null,
      })
    : null;

  return (
    <StudentAdmissionEditor
      id={id}
      initialRecord={initialRecord?.data || initialRecord || null}
      apiEndpoint="/api/students/edit"
      backHref="/dashboard/admin/students-management"
      backLabel="⬅ তালিকায় ফিরে যান"
      redirectHref="/dashboard/admin/students-management"
    />
  );
}
