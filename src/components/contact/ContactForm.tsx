"use client";
import { useActionState } from "react";
import styles from "./ContactForm.module.css";
import Field from "../ui/Field";
import Button from "../ui/Button";

export type ContactState = {
  error: string | null;
  message: string;
};

type ContactFormProps = {
  action: (state: ContactState, formData: FormData) => Promise<ContactState>;
};

export default function ContactForm({ action }: ContactFormProps) {
  const [state, formAction, isPending] = useActionState(action, {
    error: null,
    message: "",
  });

  return (
    <form className={styles.contactForm} action={formAction}>
      <Field label="Your name" htmlFor="name">
        <input id="name" name="name" placeholder="Name" required />
      </Field>
      <Field label="Email address" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          placeholder="Email"
          required
        />
      </Field>
      <Field label="Subject" htmlFor="subject" full>
        <input id="subject" name="subject" placeholder="How can I help you?" />
      </Field>
      <Field label="Your message" htmlFor="message" full>
        <textarea
          id="message"
          name="message"
          placeholder="Tell me a little about your project..."
          required
        />
      </Field>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Sending…" : "Send Message ↗"}
      </Button>

      {state.error ? (
        <p className={styles.mutedFull} role="alert">
          {state.error}
        </p>
      ) : (
        <p className={styles.mutedFull} aria-live="polite">
          {state.message}
        </p>
      )}
    </form>
  );
}
