import ContactForm from "@/components/contact/ContactForm";
import Tag from "@/components/ui/Tag";
import Heading from "@/components/ui/Heading";
import { pageMetadata } from "@/lib/site";
import { sendContactEmail } from "./actions";

export const metadata = pageMetadata({ path: "/contact" });

export default function page() {
  return (
    <div>
      <div className="section-title center-align">
        <Tag>Get in touch</Tag>
        <Heading>Tell me what you&apos;re building.</Heading>
      </div>
      <ContactForm action={sendContactEmail} />
    </div>
  );
}
