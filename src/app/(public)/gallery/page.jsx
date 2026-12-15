import GalleryTab from "@/components/public/gallery/GalleryTab";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicGallery } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "গ্যালারি | Gallery",
});

export default async function GalleryPage() {
  const galleryRes = await getPublicGallery();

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
