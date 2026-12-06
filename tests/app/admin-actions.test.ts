import { beforeEach, describe, expect, it, vi } from "vitest";
import { archiveDraft, logoutAdmin, publishDraft } from "@/app/admin/actions";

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
      article: { updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
    },
    articleUpdateMany: vi.fn(),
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

function form(id: unknown = articleId) {
  const formData = new FormData();
  formData.set("articleId", String(id));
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
    mocks.tx.article.updateMany.mockResolvedValue({ count: 1 });
    mocks.tx.article.findUniqueOrThrow.mockResolvedValue({
      slug: "published-slug",
    });
    mocks.articleUpdateMany.mockResolvedValue({ count: 1 });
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
