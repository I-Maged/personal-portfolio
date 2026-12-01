import ContactForm from "@/components/contact/ContactForm";
import { sendContactEmail } from "./actions";
import styles from "./contact.module.css";

export default function page() {
  return (
    <div className={styles.contactPage}>
      <div className={styles.contactHeading}>
        <p>Get in touch</p>
        <h2>Let&apos;s make something great</h2>
      </div>
      <ContactForm action={sendContactEmail} />
    </div>
  );
}
