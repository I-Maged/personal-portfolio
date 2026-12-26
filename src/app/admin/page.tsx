import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { requireAdmin } from "@/lib/admin";
import EditDraftForm from "@/components/admin/EditDraftForm";
import {
  listAdminDrafts,
  listAdminPublishedArticles,
  listRecentGenerationRuns,
} from "@/lib/blog/data";
import {
  archiveDraft,
  logoutAdmin,
  publishDraft,
  updateDraft,
} from "./actions";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "Editorial review | Tech Journal",
  robots: { index: false, follow: false },
};

export const instant = false;

type AdminUser = Awaited<ReturnType<typeof requireAdmin>>;

export default async function AdminPage() {
  const user = await requireAdmin();

  return (
    <Suspense
      fallback={
        <section className={styles.page}>
          <p className={styles.muted}>Loading the editorial desk…</p>
        </section>
      }
    >
      <AdminDashboard user={user} />
    </Suspense>
  );
}

async function AdminDashboard({ user }: { user: AdminUser }) {
  await connection();
  const [drafts, published, runs] = await Promise.all([
    listAdminDrafts(),
    listAdminPublishedArticles(),
    listRecentGenerationRuns(),
  ]);

  return (
    <section className={styles.page} aria-labelledby="admin-title">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Editorial desk</p>
          <h1 className={styles.pageTitle} id="admin-title">
            Review AI drafts
          </h1>
          <p>Signed in as {user.email}</p>
        </div>
        <form action={logoutAdmin}>
          <button className="rn-btn" type="submit">
            Sign out
          </button>
        </form>
      </header>

      <div className={styles.sections}>
        <section aria-labelledby="drafts-title">
          <h2 className={styles.sectionTitle} id="drafts-title">
            Drafts awaiting review ({drafts.length})
          </h2>
          {drafts.length > 0 ? (
            <div className={styles.draftList}>
              {drafts.map((draft) => (
                <article className={styles.draft} key={draft.id}>
                  <h3>{draft.title}</h3>
                  <p className={styles.draftSummary}>{draft.summary}</p>
                  <div className={styles.draftContent}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {draft.content}
                    </ReactMarkdown>
                  </div>
                  <details className={styles.editDisclosure}>
                    <summary className={styles.editSummary}>Edit draft</summary>
                    <EditDraftForm
                      articleId={draft.id}
                      title={draft.title}
                      summary={draft.summary}
                      content={draft.content}
                      action={updateDraft}
                    />
                  </details>
                  {draft.sources.length > 0 ? (
                    <ol
                      className={styles.sourceList}
                      aria-label="Article sources"
                    >
                      {draft.sources.map((source) => (
                        <li key={source.id}>
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {source.title}
                          </a>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  <div className={styles.actions}>
                    <form action={publishDraft}>
                      <input type="hidden" name="articleId" value={draft.id} />
                      <button className="rn-btn" type="submit">
                        Publish
                      </button>
                    </form>
                    <form action={archiveDraft}>
                      <input type="hidden" name="articleId" value={draft.id} />
                      <button
                        className={`rn-btn ${styles.secondaryButton}`}
                        type="submit"
                      >
                        Archive
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>
              No drafts are waiting for review.
            </p>
          )}
        </section>

        <section aria-labelledby="published-title">
          <h2 className={styles.sectionTitle} id="published-title">
            Published articles ({published.length})
          </h2>
          {published.length > 0 ? (
            <div className={styles.draftList}>
              {published.map((article) => (
                <article className={styles.draft} key={article.id}>
                  <h3>{article.title}</h3>
                  {article.publishedAt ? (
                    <p className={styles.publishedDate}>
                      <time dateTime={article.publishedAt.toISOString()}>
                        {new Intl.DateTimeFormat("en", {
                          dateStyle: "long",
                        }).format(article.publishedAt)}
                      </time>
                    </p>
                  ) : null}
                  <p className={styles.draftSummary}>{article.summary}</p>
                  <details className={styles.editDisclosure}>
                    <summary className={styles.editSummary}>Edit draft</summary>
                    <EditDraftForm
                      articleId={article.id}
                      title={article.title}
                      summary={article.summary}
                      content={article.content}
                      action={updateDraft}
                    />
                  </details>
                  {article.sources.length > 0 ? (
                    <ol
                      className={styles.sourceList}
                      aria-label="Article sources"
                    >
                      {article.sources.map((source) => (
                        <li key={source.id}>
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {source.title}
                          </a>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>No published articles yet.</p>
          )}
        </section>

        <section aria-labelledby="runs-title">
          <h2 className={styles.sectionTitle} id="runs-title">
            Recent generation runs
          </h2>
          <div className={styles.runPanel}>
            {runs.length > 0 ? (
              <ul className={styles.runList}>
                {runs.map((run) => (
                  <li key={run.id}>
                    <strong>
                      {new Intl.DateTimeFormat("en", {
                        dateStyle: "medium",
                      }).format(run.runDate)}
                      {" · "}
                      {run.status}
                    </strong>
                    {run.article ? <p>{run.article.title}</p> : null}
                    {run.error ? (
                      <details>
                        <summary>Generation error</summary>
                        <p>{run.error}</p>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.emptyState}>No generation runs yet.</p>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
