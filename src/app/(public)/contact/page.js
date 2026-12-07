import ContactComponent from "@/components/public/contact/ContactComponent";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({
  title: "যোগাযোগ | Contact",
});

export default function ContactPage() {
  return (
    <div className="page-wrapper flex items-center justify-center">
      <div className="w-full">
        <ContactComponent />
      </div>
    </div>
  );
}
