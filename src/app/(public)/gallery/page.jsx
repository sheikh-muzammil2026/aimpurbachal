import GalleryTab from "@/components/public/gallery/GalleryTab";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({
  title: "গ্যালারি | Gallery",
});

export default async function GalleryPage() {
  const galleryRes = await expressGet("/api/gallery", {
    revalidate: 120,
    tags: ["gallery"],
    fallback: { success: false, photos: [], videos: [] },
  });

  const initialGallery = {
    photos: Array.isArray(galleryRes?.photos) ? galleryRes.photos : [],
    videos: Array.isArray(galleryRes?.videos) ? galleryRes.videos : [],
  };

  return (
    <div className="page-wrapper">
      <GalleryTab initialGallery={initialGallery} />
    </div>
  );
}
