import FeaturedSections from "@/components/home/featuredSection";
import HeroSection from "@/components/home/hero";
import WhyChooseUs from "@/components/home/whyChooseUs";
import GallerySection from "@/components/home/GallerySection";
import HomeCtaBanner from "@/components/home/ctaBanner";
import Faculty from "@/components/home/Faculty";
import { getPublicFaculty, getPublicGallery } from "@/lib/serverData";

export default async function HomePage() {
  const [facultyRes, galleryRes] = await Promise.all([
    getPublicFaculty(),
    getPublicGallery(),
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
