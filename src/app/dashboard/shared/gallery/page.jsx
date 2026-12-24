import ClientPage from "@/components/dashboard/shared/gallery/GalleryUploadClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [gallery] = await Promise.all([
    expressGet("/api/gallery", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ gallery }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}
