import FeaturedSections from "@/components/public/home/featuredSection";
import HeroSection from "@/components/public/home/hero";
import WhyChooseUs from "@/components/public/home/whyChooseUs";
import GallerySection from "@/components/public/home/GallerySection";
import HomeCtaBanner from "@/components/public/home/ctaBanner";
import Faculty from "@/components/public/home/Faculty";
import { expressGet } from "@/lib/expressApi";

export default async function HomePage() {
  const [facultyRes, galleryRes] = await Promise.all([
    expressGet("/api/faculty", {
      revalidate: 300,
      tags: ["faculty", "teachers"],
      fallback: { success: false, data: [] },
    }),
    expressGet("/api/gallery", {
      revalidate: 300,
      tags: ["gallery"],
      fallback: { success: false, photos: [], videos: [] },
    }),
  ]);

  const initialFaculty = Array.isArray(facultyRes?.data)
    ? facultyRes.data
    : Array.isArray(facultyRes)
      ? facultyRes
      : [];

  const initialGallery = {
    photos: Array.isArray(galleryRes?.photos) ? galleryRes.photos : [],
    videos: Array.isArray(galleryRes?.videos) ? galleryRes.videos : [],
  };

  return (
    <div>
      <HeroSection />
      <WhyChooseUs />
      <FeaturedSections />
      <Faculty initialTeachers={initialFaculty} />
      <GallerySection initialGallery={initialGallery} />
      <HomeCtaBanner />
    </div>
  );
}
