"use client";

import { useActionState } from "react";
import styles from "./AdminLoginForm.module.css";

export type LoginState = {
  error: string | null;
};

type AdminLoginFormProps = {
  action: (state: LoginState, formData: FormData) => Promise<LoginState>;
};

export default function AdminLoginForm({ action }: AdminLoginFormProps) {
  const [state, formAction, isPending] = useActionState(action, {
    error: null,
  });

  return (
    <form className={styles.form} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="admin-email">Email address</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state.error ? <p role="alert">{state.error}</p> : null}
      <button className="rn-btn" type="submit" disabled={isPending}>
        {isPending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
