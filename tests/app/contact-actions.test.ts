import { beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: vi.fn(function () {
    return { emails: { send: sendMock } };
  }),
}));

import { sendContactEmail } from "@/app/contact/actions";
import type { ContactState } from "@/components/contact/ContactForm";

const state: ContactState = { error: null, message: "" };

function createFormData(
  values: {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  } = {},
) {
  const formData = new FormData();
  formData.set("name", values.name ?? "");
  formData.set("email", values.email ?? "");
  formData.set("subject", values.subject ?? "");
  formData.set("message", values.message ?? "");
  return formData;
}

describe("sendContactEmail", () => {
  beforeEach(() => {
    sendMock.mockReset();
    process.env.ADMIN_EMAIL = "admin@example.com";
  });

  it("rejects submissions without a name, email, and message", async () => {
    const nextState = await sendContactEmail(
      state,
      createFormData({ email: "jane@example.com", message: "Hi there" }),
    );

    expect(nextState.error).toBeTruthy();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("emails the admin with a reply-to address", async () => {
    sendMock.mockResolvedValue({ data: { id: "email-id" }, error: null });

    const nextState = await sendContactEmail(
      state,
      createFormData({
        name: "Jane",
        email: "jane@example.com",
        subject: "Hello",
        message: "Hi there",
      }),
    );

    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "admin@example.com",
        replyTo: "jane@example.com",
        subject: "Hello",
      }),
    );
    expect(nextState.error).toBeNull();
    expect(nextState.message).toContain("Thanks");
  });

  it("returns an error state when the provider fails", async () => {
    sendMock.mockResolvedValue({ data: null, error: new Error("boom") });

    const nextState = await sendContactEmail(
      state,
      createFormData({
        name: "Jane",
        email: "jane@example.com",
        message: "Hi there",
      }),
    );

    expect(nextState.error).toBeTruthy();
  });
});
