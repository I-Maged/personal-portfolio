import ContactForm from "@/components/contact/ContactForm";
import Tag from "@/components/ui/Tag";
import Heading from "@/components/ui/Heading";
import { sendContactEmail } from "./actions";

export default function page() {
  return (
    <div>
      <div className="section-title center-align">
        <Tag>Get in touch</Tag>
        <Heading>Let&apos;s make something great</Heading>
      </div>
      <ContactForm action={sendContactEmail} />
    </div>
  );
}
