import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/password-recovery";
import { RecoverySubmit } from "@/components/auth/recovery-submit";

export const metadata: Metadata = {
  title: "Forgot Password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const notice =
    status === "sent" ? "If an account uses that email, a reset link will arrive shortly. Check your spam folder and open the newest link in this same browser."
    : status === "expired" ? "This reset link is invalid, expired, or was opened in a different browser. Request a new link below."
    : status === "email" ? "Enter a valid email address."
    : null;

  return (
    <section className="rounded-2xl border border-[#ead6c5] bg-white/75 p-8 shadow-sm">
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="mt-3 leading-7 text-[#67564c]">
        Enter the email address associated with your Selah Ember account.
      </p>
      {notice && (
        <p role={status === "sent" ? "status" : "alert"} className="mt-6 rounded-xl bg-[#fff4e8] px-4 py-3 text-sm text-[#8a3f1e]">
          {notice}
        </p>
      )}
      <form action={requestPasswordReset} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-[#3b312b]">Account email</span>
          <input
            name="email" type="email" autoComplete="email" maxLength={254} required
            className="mt-2 w-full rounded-xl border border-[#ead6c5] bg-white px-4 py-3"
          />
        </label>
        <RecoverySubmit label="Send reset link" pendingLabel="Requesting link…" />
      </form>
      <Link href="/signin" className="mt-6 inline-block text-sm font-semibold text-[#8a3f1e] underline">
        Back to sign in
      </Link>
    </section>
  );
}
