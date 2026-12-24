import ClientPage from "@/components/dashboard/admin/AdminAdmissionClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page() {
  const user = await getServerAuthUser();
  const admissions = await expressGet("/api/admissions", {
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ admissions }}
      initialUser={user}
    />
  );
}
