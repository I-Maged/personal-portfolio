"use client";

import { useActionState } from "react";
import type { UpdateDraftResult } from "@/app/admin/actions";
import styles from "@/app/admin/admin.module.css";

type EditDraftFormProps = {
  articleId: string;
  title: string;
  summary: string;
  content: string;
  action: (formData: FormData) => Promise<UpdateDraftResult>;
};

export default function EditDraftForm({
  articleId,
  title,
  summary,
  content,
  action,
}: EditDraftFormProps) {
  const [state, formAction, isPending] = useActionState<
    UpdateDraftResult | null,
    FormData
  >(async (_previous, formData) => action(formData), null);

  const statusText = isPending
    ? "Saving…"
    : state?.ok
      ? "Saved"
      : state
        ? state.error
        : "";

  const fieldId = (name: string) => `edit-${name}-${articleId}`;

  return (
    <form className={styles.editForm} action={formAction}>
      <input type="hidden" name="articleId" value={articleId} />
      <div className={styles.editField}>
        <label htmlFor={fieldId("title")}>Title</label>
        <input
          id={fieldId("title")}
          name="title"
          type="text"
          defaultValue={title}
          maxLength={180}
          required
        />
      </div>
      <div className={styles.editField}>
        <label htmlFor={fieldId("summary")}>Summary</label>
        <textarea
          id={fieldId("summary")}
          name="summary"
          rows={3}
          defaultValue={summary}
          maxLength={500}
          required
        />
      </div>
      <div className={styles.editField}>
        <label htmlFor={fieldId("content")}>Content</label>
        <textarea
          id={fieldId("content")}
          name="content"
          rows={14}
          defaultValue={content}
          required
        />
      </div>
      <div className={styles.editActions}>
        <button className="rn-btn" type="submit" disabled={isPending}>
          Save changes
        </button>
        <p className={styles.editStatus} role="status" aria-live="polite">
          {statusText}
        </p>
      </div>
    </form>
  );
}
