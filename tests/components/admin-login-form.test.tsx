import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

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
});
