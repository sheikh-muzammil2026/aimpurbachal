import StudentAdmissionEditor from "@/components/shared/admission/StudentAdmissionEditor";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

<<<<<<< HEAD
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
=======
import StudentAdmissionEditor from "@/components/shared/admission/StudentAdmissionEditor";
import { useParams } from "next/navigation";
export default function EditStudentPage() {
  const params = useParams();
  const id = params?.id;
>>>>>>> f427392558fbc0b979c0cc5273e6665e10bc8152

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
