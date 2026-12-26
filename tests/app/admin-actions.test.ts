import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  archiveDraft,
  logoutAdmin,
  publishDraft,
  updateDraft,
} from "@/app/admin/actions";

const articleId = "123e4567-e89b-42d3-a456-426614174000";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    revalidatePath: vi.fn(),
    requireAdmin: vi.fn(),
    createClient: vi.fn(),
    signOut: vi.fn(),
    transaction: vi.fn(),
    tx: {
      $queryRaw: vi.fn(),
      $executeRaw: vi.fn(),
      article: { updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
    },
    articleUpdateMany: vi.fn(),
    embedText: vi.fn(),
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/admin", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createClient,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    article: { updateMany: mocks.articleUpdateMany },
  },
}));
vi.mock("@/lib/embeddings/provider", () => ({
  embedText: mocks.embedText,
}));

function form(id: unknown = articleId) {
  const formData = new FormData();
  formData.set("articleId", String(id));
  return formData;
}

function editForm(
  overrides: Partial<
    Record<"articleId" | "title" | "summary" | "content", string>
  > = {},
) {
  const formData = new FormData();
  formData.set("articleId", overrides.articleId ?? articleId);
  formData.set("title", overrides.title ?? "Updated title");
  formData.set("summary", overrides.summary ?? "Updated summary");
  formData.set("content", overrides.content ?? "Updated content");
  return formData;
}

describe("admin server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ email: "admin@example.com" });
    mocks.createClient.mockResolvedValue({ auth: { signOut: mocks.signOut } });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.transaction.mockImplementation(
      async (callback: (transaction: typeof mocks.tx) => unknown) =>
        callback(mocks.tx),
    );
    mocks.tx.$queryRaw.mockResolvedValue([{ isReady: true, dimensions: 384 }]);
    mocks.tx.$executeRaw.mockResolvedValue(1);
    mocks.tx.article.updateMany.mockResolvedValue({ count: 1 });
    mocks.tx.article.findUniqueOrThrow.mockResolvedValue({
      slug: "published-slug",
    });
    mocks.articleUpdateMany.mockResolvedValue({ count: 1 });
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "@cf/baai/bge-m3",
    });
  });

  describe("publishDraft", () => {
    it("verifies the embedding, publishes the draft, and revalidates affected paths", async () => {
      await expect(publishDraft(form())).resolves.toBeUndefined();

      expect(mocks.requireAdmin).toHaveBeenCalledOnce();
      expect(mocks.tx.$queryRaw).toHaveBeenCalledOnce();
      expect(mocks.tx.article.updateMany).toHaveBeenCalledWith({
        where: { id: articleId, status: "draft" },
        data: { status: "published", publishedAt: expect.any(Date) },
      });
      expect(mocks.revalidatePath.mock.calls.map((call) => call[0])).toEqual([
        "/blog",
        "/blog/published-slug",
        "/admin",
      ]);
    });

    it("rejects a malformed article ID before touching the database", async () => {
      await expect(publishDraft(form("not-a-uuid"))).rejects.toThrow(
        "A valid article ID is required",
      );
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("blocks publishing without a stored embedding", async () => {
      mocks.tx.$queryRaw.mockResolvedValue([]);

      await expect(publishDraft(form())).rejects.toThrow("valid embedding");
      expect(mocks.tx.article.updateMany).not.toHaveBeenCalled();
    });

    it("rejects when the draft is no longer available", async () => {
      mocks.tx.article.updateMany.mockResolvedValue({ count: 0 });

      await expect(publishDraft(form())).rejects.toThrow(
        "The draft is no longer available to publish",
      );
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it("does not query the database for an unauthenticated caller", async () => {
      mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT"));

      await expect(publishDraft(form())).rejects.toThrow("NEXT_REDIRECT");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });
  });

  describe("archiveDraft", () => {
    it("archives a draft and revalidates the admin page", async () => {
      await expect(archiveDraft(form())).resolves.toBeUndefined();

      expect(mocks.articleUpdateMany).toHaveBeenCalledWith({
        where: { id: articleId, status: "draft" },
        data: { status: "archived" },
      });
      expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
      expect(mocks.revalidatePath).toHaveBeenCalledOnce();
    });

    it("rejects an invalid ID or a draft that is no longer available", async () => {
      await expect(archiveDraft(form("bad-id"))).rejects.toThrow(
        "A valid article ID is required",
      );

      mocks.articleUpdateMany.mockResolvedValue({ count: 0 });
      await expect(archiveDraft(form())).rejects.toThrow(
        "The draft is no longer available to archive",
      );
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("updateDraft", () => {
    it("updates the draft fields, upserts the new embedding, and revalidates", async () => {
      await expect(
        updateDraft(
          editForm({
            title: "  New title  ",
            summary: "  New summary  ",
            content: "  New content  ",
          }),
        ),
      ).resolves.toEqual({ ok: true });

      expect(mocks.requireAdmin).toHaveBeenCalledOnce();
      expect(mocks.embedText).toHaveBeenCalledWith(
        "New title\nNew summary\nNew content",
      );
      expect(mocks.transaction).toHaveBeenCalledOnce();
      expect(mocks.tx.article.updateMany).toHaveBeenCalledWith({
        where: { id: articleId, status: { in: ["draft", "published"] } },
        data: {
          title: "New title",
          summary: "New summary",
          content: "New content",
        },
      });
      expect(mocks.tx.$executeRaw).toHaveBeenCalledOnce();
      const [strings, storedId, vector, model, dimensions] =
        mocks.tx.$executeRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toContain("INSERT INTO public.article_embeddings");
      expect(sql).toContain("ON CONFLICT (article_id) DO UPDATE SET");
      expect(storedId).toBe(articleId);
      expect(vector).toBe("[0.25,-0.5]");
      expect(model).toBe("@cf/baai/bge-m3");
      expect(dimensions).toBe(2);
      expect(mocks.revalidatePath.mock.calls.map((call) => call[0])).toEqual([
        "/admin",
        "/blog",
        "/blog/published-slug",
      ]);
    });

    it("does not touch embeddings or revalidate when fields are invalid", async () => {
      const cases = [
        { title: "   " },
        { title: "x".repeat(181) },
        { summary: "" },
        { summary: "x".repeat(501) },
        { content: "   " },
      ];

      for (const overrides of cases) {
        const result = await updateDraft(editForm(overrides));
        expect(result).toMatchObject({ ok: false });
        if (!result.ok) {
          expect(result.error.length).toBeGreaterThan(0);
        }
      }

      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.embedText).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it("updates a published article and revalidates /blog and its article page", async () => {
      mocks.tx.article.updateMany.mockImplementation(
        ({ where }: { where: { status: { in: string[] } } }) =>
          Promise.resolve({
            count: where.status.in.includes("published") ? 1 : 0,
          }),
      );

      await expect(updateDraft(editForm())).resolves.toEqual({ ok: true });
      expect(mocks.tx.article.updateMany).toHaveBeenCalledWith({
        where: { id: articleId, status: { in: ["draft", "published"] } },
        data: {
          title: "Updated title",
          summary: "Updated summary",
          content: "Updated content",
        },
      });
      expect(mocks.tx.$executeRaw).toHaveBeenCalledOnce();
      expect(mocks.revalidatePath.mock.calls.map((call) => call[0])).toEqual([
        "/admin",
        "/blog",
        "/blog/published-slug",
      ]);
    });

    it("refuses to edit an archived article without touching embeddings or revalidating", async () => {
      mocks.tx.article.updateMany.mockImplementation(
        ({ where }: { where: { status: { in: string[] } } }) =>
          Promise.resolve({
            count: where.status.in.includes("archived") ? 1 : 0,
          }),
      );

      await expect(updateDraft(editForm())).resolves.toEqual({
        ok: false,
        error: "The article is no longer available to edit",
      });
      expect(mocks.tx.$executeRaw).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it("returns an error and leaves the draft untouched when embedding fails", async () => {
      mocks.embedText.mockRejectedValue(new Error("provider unavailable"));

      await expect(updateDraft(editForm())).resolves.toEqual({
        ok: false,
        error: "provider unavailable",
      });
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.tx.article.updateMany).not.toHaveBeenCalled();
      expect(mocks.tx.$executeRaw).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it("rejects a non-admin caller before reading or mutating data", async () => {
      mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT"));

      await expect(updateDraft(editForm())).rejects.toThrow("NEXT_REDIRECT");
      expect(mocks.embedText).not.toHaveBeenCalled();
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("logoutAdmin", () => {
    it("signs out the admin and revalidates the admin page", async () => {
      await expect(logoutAdmin()).resolves.toBeUndefined();

      expect(mocks.requireAdmin).toHaveBeenCalledOnce();
      expect(mocks.signOut).toHaveBeenCalledOnce();
      expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
    });

    it("throws when Supabase cannot end the session", async () => {
      const cause = new Error("sign out failed");
      mocks.signOut.mockResolvedValue({ error: cause });

      await expect(logoutAdmin()).rejects.toMatchObject({
        message: "Could not sign out of the admin account",
        cause,
      });
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
  });
});
