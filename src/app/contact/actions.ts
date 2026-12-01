"use server";

import { Resend } from "resend";

import type { ContactState } from "@/components/contact/ContactForm";

export async function sendContactEmail(
  state: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email || !message) {
    return {
      error: "Please add your name, email address, and a message.",
      message: state.message,
    };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev",
      to: process.env.ADMIN_EMAIL ?? "",
      replyTo: email,
      subject: subject || `New message from ${name}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Subject: ${subject || "No subject"}`,
        "",
        message,
      ].join("\n"),
      html: `<p>New message from ${name} (${email}).</p><p>${subject || "No subject"}</p><p>${message}</p>`,
    });

    if (error) {
      console.error("Contact form email failed", error);
      return {
        error: "Could not send your message right now.",
        message: state.message,
      };
    }

    return { error: null, message: "Thanks! Your message has been sent." };
  } catch (error) {
    console.error("Contact form email failed", error);
    return {
      error: "Could not send your message right now.",
      message: state.message,
    };
  }
}
