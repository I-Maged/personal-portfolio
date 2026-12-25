import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ContactForm, {
  type ContactState,
} from "@/components/contact/ContactForm";

const action = vi.fn(async (): Promise<ContactState> => ({
  error: null,
  message: "Thanks! Your message has been sent.",
}));

function fillFields() {
  fireEvent.change(screen.getByLabelText("Your name"), {
    target: { value: "Jane" },
  });
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "jane@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Your message"), {
    target: { value: "Hello there" },
  });
}

describe("ContactForm", () => {
  beforeEach(() => {
    action.mockReset();
    action.mockImplementation(async () => ({
      error: null,
      message: "Thanks! Your message has been sent.",
    }));
  });

  it("sends the contact form through the server action and shows the success message", async () => {
    const { container } = render(<ContactForm action={action} />);
    const form = container.querySelector("form");

    fillFields();
    fireEvent.submit(form!);

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText("Thanks! Your message has been sent."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send Message ↗" }),
    ).toBeEnabled();
  });

  it("shows the error message when the server action fails", async () => {
    action.mockResolvedValue({
      error: "Could not send your message right now.",
      message: "",
    });

    const { container } = render(<ContactForm action={action} />);
    const form = container.querySelector("form");

    fillFields();
    fireEvent.submit(form!);

    expect(
      await screen.findByText("Could not send your message right now."),
    ).toBeInTheDocument();
  });

  it("uses the updated subject and message placeholders", () => {
    render(<ContactForm action={action} />);

    expect(
      screen.getByPlaceholderText("What's this about?"),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("A few lines is enough."),
    ).toBeInTheDocument();
  });

  it("labels the submit button and disables it while sending", async () => {
    action.mockImplementation(() => new Promise<ContactState>(() => {}));
    const { container } = render(<ContactForm action={action} />);

    expect(
      screen.getByRole("button", { name: "Send Message ↗" }),
    ).toHaveAttribute("type", "submit");

    fillFields();
    fireEvent.submit(container.querySelector("form")!);

    expect(
      await screen.findByRole("button", { name: "Sending…" }),
    ).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Send Message ↗" })).toBeNull();
  });
});
