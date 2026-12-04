"use server";

import { redirect } from "next/navigation";
import { logRequestEvent } from "@/lib/observability/request";
import { getSiteUrl } from "@/lib/site-url";
import { createRecoveryClient } from "@/lib/supabase/recovery";

export async function requestPasswordReset(formData: FormData) {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/forgot-password?status=email");
  }

  const recovery = await createRecoveryClient();
  const { error } = await recovery.supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/auth/recovery", getSiteUrl()).href,
  });

  if (!error) {
    // Don't replace a usable verifier when a resend was throttled or rejected.
    recovery.saveCookies();
  } else if (error.status === 0 || (error.status && error.status >= 500)) {
    await logRequestEvent("warn", "auth.recovery.request_unavailable", { provider: "supabase", status: error.status });
  }

  // Do not reveal whether the email has an account, including on throttled sends.
  redirect("/forgot-password?status=sent");
}

export async function setRecoveredPassword(formData: FormData) {
  const recovery = await createRecoveryClient();
  const { data: { user } } = await recovery.supabase.auth.getUser();
  if (!user) redirect("/forgot-password?status=expired");

  const password = formData.get("password");
  const confirmation = formData.get("confirmPassword");
  if (typeof password !== "string" || password.length < 8 || !password.trim()) {
    redirect("/reset-password?status=weak");
  }
  // Sign-in and signup trim password input. Reject (rather than silently change)
  // leading/trailing whitespace so recovery cannot create an unusable credential.
  if (password !== password.trim()) redirect("/reset-password?status=spaces");
  if (password !== confirmation) redirect("/reset-password?status=mismatch");

  const { error } = await recovery.supabase.auth.updateUser({ password });
  if (error) {
    recovery.saveCookies();
    if (error.code === "same_password") redirect("/reset-password?status=same");
    if (error.code === "weak_password") redirect("/reset-password?status=weak");
    if (error.status === 401 || error.code === "session_not_found") {
      redirect("/forgot-password?status=expired");
    }
    redirect("/reset-password?status=retry");
  }

  // Close only the temporary recovery session; don't sign out unrelated sessions here.
  try {
    await recovery.supabase.auth.signOut({ scope: "local" });
  } catch {
    // The password has already changed; always remove local recovery credentials.
  } finally {
    recovery.clearCookies();
  }
  redirect("/signin?reset=success");
}
