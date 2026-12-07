import StudentAdmissionEditor from "@/components/shared/admission/StudentAdmissionEditor";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function EditAdmissionPage({ params }) {
  const { id } = await params;
  const user = await getServerAuthUser();

  const initialRecord = id
    ? await expressGet(`/api/admissions/edit/${encodeURIComponent(id)}`, {
        user,
        cache: "no-store",
        fallback: null,
      })
    : null;

  return (
    <StudentAdmissionEditor
      id={id}
      initialRecord={initialRecord?.data || initialRecord || null}
      apiEndpoint="/api/admissions/edit"
      backHref="/dashboard/admin/admission?section=requests"
      backLabel="⬅ নির্দেশিকাতে ফিরে যান"
      redirectHref="/dashboard/admin/admission?section=requests"
    />
  );
}
