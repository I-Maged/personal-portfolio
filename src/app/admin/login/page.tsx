import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { loginAdmin } from "./actions";
import { getAdminUser } from "@/lib/admin";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Admin sign in | Tech Journal",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <section className={styles.loginPage}>
          <p className={styles.muted}>Checking administrator access…</p>
        </section>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}

async function AdminLoginContent() {
  if (await getAdminUser()) {
    redirect("/admin");
  }

  return (
    <section className={styles.loginPage} aria-labelledby="admin-login-title">
      <div className={styles.loginPanel}>
        <p className={styles.eyebrow}>Private editorial access</p>
        <h1 id="admin-login-title">Sign in to review drafts</h1>
        <p className={styles.muted}>
          Only the configured administrator account can access the review desk.
        </p>
        <AdminLoginForm action={loginAdmin} />
      </div>
    </section>
  );
}
