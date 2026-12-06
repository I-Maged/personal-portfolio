import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Button from "@/components/ui/Button";
import Tag from "@/components/ui/Tag";

describe("Button", () => {
  it("renders a link when an href is provided", () => {
    render(<Button href="/contact">Let&apos;s Talk ↗</Button>);

    const link = screen.getByRole("link", { name: "Let's Talk ↗" });
    expect(link).toHaveAttribute("href", "/contact");
    expect(link).toHaveClass("btn");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("defaults to a button with type button", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("supports submit type, extra classes, and click handlers", () => {
    const onClick = vi.fn();
    render(
      <Button type="submit" className="extra" onClick={onClick}>
        Send
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Send" });
    expect(button).toHaveAttribute("type", "submit");
    expect(button).toHaveClass("btn", "extra");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("forwards the disabled state to a button and blocks clicks", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Tag", () => {
  it("renders its children in a styled span", () => {
    render(<Tag>Welcome to my world</Tag>);

    const tag = screen.getByText("Welcome to my world");
    expect(tag.tagName).toBe("SPAN");
    expect(tag).toHaveClass("tag");
  });
});
