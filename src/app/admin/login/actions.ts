"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/security";
import type { LoginState } from "@/components/admin/AdminLoginForm";

export async function loginAdmin(
  previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  void previousState;
  const email = formData.get("email");
  const password = formData.get("password");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    email.length > 254 ||
    password.length > 1024
  ) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { error: "Email or password is incorrect." };
  }

  if (!isAdminEmail(data.user.email, process.env.ADMIN_EMAIL)) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error("Could not clear the non-admin Supabase session", {
        cause: signOutError,
      });
    }
    return { error: "Email or password is incorrect." };
  }

  redirect("/admin");
}
