import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Field from "@/components/contact/Field";

describe("Field", () => {
  it("associates its label with the child input", () => {
    const { container } = render(
      <Field label="Your name" htmlFor="name">
        <input id="name" placeholder="Name" />
      </Field>,
    );

    expect(screen.getByLabelText("Your name")).toHaveAttribute("id", "name");
    expect(container.querySelector(".field")).toBeInTheDocument();
    expect(container.querySelector(".full")).toBeNull();
  });

  it("applies the full-width modifier when requested", () => {
    const { container } = render(
      <Field label="Your message" htmlFor="message" full>
        <textarea id="message" />
      </Field>,
    );

    expect(screen.getByLabelText("Your message")).toBeInTheDocument();
    expect(container.querySelector(".field")).toHaveClass("full");
  });
});
