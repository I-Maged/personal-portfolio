import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminEmail, isMissingAuthSession } from "@/lib/security";

export async function getAdminUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (isMissingAuthSession(error)) {
      return null;
    }
    throw new Error("Could not verify the Supabase session", { cause: error });
  }

  if (!isAdminEmail(data.user?.email, process.env.ADMIN_EMAIL)) {
    return null;
  }

  return data.user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getAdminUser();
  if (!user) {
    redirect("/admin/login");
  }

  return user;
}
