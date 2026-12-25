import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContactPage, { metadata } from "@/app/contact/page";

vi.mock("@/app/contact/actions", () => ({
  sendContactEmail: vi.fn(),
}));

describe("ContactPage", () => {
  it("declares the contact page canonical and Open Graph URL", () => {
    expect(metadata.alternates?.canonical).toBe("/contact");
    expect(metadata.openGraph?.url).toBe("/contact");
  });

  it("renders the contact form with its labelled fields", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("heading", {
        name: "Tell me what you're building.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Get in touch")).toBeInTheDocument();
    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Subject")).toBeInTheDocument();
    expect(screen.getByLabelText("Your message")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("What's this about?"),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("A few lines is enough."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Send Message/ }),
    ).toBeInTheDocument();
  });
});
