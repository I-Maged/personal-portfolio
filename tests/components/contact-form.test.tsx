import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ContactForm, {
  type ContactState,
} from "@/components/contact/ContactForm";

const action = vi.fn(async (): Promise<ContactState> => ({
  error: null,
  message: "Thanks! Your message has been sent.",
}));

describe("ContactForm", () => {
  beforeEach(() => {
    action.mockClear();
  });

  it("sends the contact form through the server action and shows the success message", async () => {
    const { container } = render(<ContactForm action={action} />);
    const form = container.querySelector("form");

    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Jane" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Your message"), {
      target: { value: "Hello there" },
    });

    fireEvent.submit(form!);

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText("Thanks! Your message has been sent."),
    ).toBeInTheDocument();
  });

  it("shows the error message when the server action fails", async () => {
    action.mockResolvedValue({
      error: "Could not send your message right now.",
      message: "",
    });

    const { container } = render(<ContactForm action={action} />);
    const form = container.querySelector("form");

    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Jane" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Your message"), {
      target: { value: "Hello there" },
    });

    fireEvent.submit(form!);

    expect(
      await screen.findByText("Could not send your message right now."),
    ).toBeInTheDocument();
  });
});
