import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AdminLoginForm, {
  type LoginState,
} from "@/components/admin/AdminLoginForm";

describe("AdminLoginForm", () => {
  it("labels credentials and allows password-manager autofill", () => {
    render(<AdminLoginForm action={async () => ({ error: null })} />);

    expect(screen.getByLabelText("Email address")).toHaveAttribute(
      "autocomplete",
      "username",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows the action error in an alert", async () => {
    const action = vi.fn(async (): Promise<LoginState> => ({
      error: "Email or password is incorrect.",
    }));
    const { container } = render(<AdminLoginForm action={action} />);

    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email or password is incorrect.",
    );
    expect(action).toHaveBeenCalledOnce();
  });

  it("disables the submit button while signing in", async () => {
    const action = vi.fn(() => new Promise<LoginState>(() => {}));
    const { container } = render(<AdminLoginForm action={action} />);

    fireEvent.submit(container.querySelector("form")!);

    const button = await screen.findByRole("button", { name: "Signing in…" });
    expect(button).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
  });
});
