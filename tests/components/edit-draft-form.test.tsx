import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EditDraftForm from "@/components/admin/EditDraftForm";

type UpdateDraftResult = { ok: true } | { ok: false; error: string };

const action = vi.fn<(formData: FormData) => Promise<UpdateDraftResult>>();

function renderForm() {
  return render(
    <EditDraftForm
      articleId="draft-1"
      title="Draft title"
      summary="Draft summary"
      content={"Line one\n\nLine **two**"}
      action={action}
    />,
  );
}

describe("EditDraftForm", () => {
  beforeEach(() => {
    action.mockReset();
    action.mockResolvedValue({ ok: true });
  });

  it("prefills the fields with the current draft values", () => {
    const { container } = renderForm();

    expect(screen.getByLabelText("Title")).toHaveValue("Draft title");
    expect(screen.getByLabelText("Summary")).toHaveValue("Draft summary");
    expect(screen.getByLabelText("Content")).toHaveValue(
      "Line one\n\nLine **two**",
    );
    expect(
      container.querySelector<HTMLInputElement>('input[name="articleId"]'),
    ).toHaveValue("draft-1");
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });

  it("submits the form and shows the saved state in a polite live region", async () => {
    const { container } = renderForm();
    const status = container.querySelector('[aria-live="polite"]');
    expect(status).toHaveAttribute("aria-live", "polite");

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(status).toHaveTextContent("Saved");
  });

  it("shows the error text returned by the action", async () => {
    action.mockResolvedValue({
      ok: false,
      error: "The draft is no longer available to edit",
    });

    const { container } = renderForm();
    fireEvent.submit(container.querySelector("form")!);

    expect(
      await screen.findByText("The draft is no longer available to edit"),
    ).toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "The draft is no longer available to edit",
    );
  });

  it("shows the saving state and disables the button while pending", async () => {
    action.mockImplementation(() => new Promise<UpdateDraftResult>(() => {}));

    const { container } = renderForm();
    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "Saving…",
    );
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });
});
