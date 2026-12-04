import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRecoveredPassword } from "@/app/actions/password-recovery";
import { PasswordField } from "@/components/auth/password-field";
import { RecoverySubmit } from "@/components/auth/recovery-submit";
import { createRecoveryClient } from "@/lib/supabase/recovery";

export const metadata: Metadata = {
  title: "Choose a New Password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: { searchParams: Promise<{ status?: string }> }) {
  const { supabase } = await createRecoveryClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?status=expired");

  const { status } = await searchParams;
  const notice =
    status === "mismatch" ? "The passwords do not match. Enter the same password in both fields."
    : status === "spaces" ? "Remove spaces at the beginning or end of your password."
    : status === "weak" ? "Choose a stronger password with at least 8 characters."
    : status === "same" ? "Choose a different password from your current one."
    : status === "retry" ? "We could not save your password. Please try again."
    : null;

  return (
    <section className="rounded-2xl border border-[#ead6c5] bg-white/75 p-8 shadow-sm">
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      <p className="mt-3 leading-7 text-[#67564c]">Use at least 8 characters.</p>
      {notice && <p role="alert" className="mt-6 rounded-xl bg-[#fff4e8] px-4 py-3 text-sm text-[#8a3f1e]">{notice}</p>}
      <form action={setRecoveredPassword} className="mt-8 space-y-5">
        <div>
          <label htmlFor="new-password" className="text-sm font-medium text-[#3b312b]">New password</label>
          <PasswordField id="new-password" autoComplete="new-password" minLength={8} required />
        </div>
        <div>
          <label htmlFor="confirm-password" className="text-sm font-medium text-[#3b312b]">Confirm new password</label>
          <PasswordField id="confirm-password" name="confirmPassword" autoComplete="new-password" minLength={8} required />
        </div>
        <RecoverySubmit label="Update password" pendingLabel="Updating password…" />
      </form>
    </section>
  );
}
