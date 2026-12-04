import Link from "next/link";
import type { Metadata } from "next";
import { signIn } from "@/app/actions/auth";
import { PasswordField } from "@/components/auth/password-field";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Selah Ember account.",
  robots: { index: false, follow: true },
};

type SignInPageProps = {
  searchParams: Promise<{
    message?: string;
    reset?: string;
  }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { message, reset } = await searchParams;

  return (
    <section className="rounded-2xl border border-[#ead6c5] bg-white/75 p-8 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#b94f22]">
        Welcome back
      </p>
      <h1 className="mt-3 text-3xl font-semibold">Sign in</h1>
      <p className="mt-3 leading-7 text-[#67564c]">
        Return to your Selah Ember fellowship space.
      </p>

      {reset === "success" && (
        <p role="status" className="mt-6 rounded-xl bg-[#fff4e8] px-4 py-3 text-sm text-[#8a3f1e]">
          Password updated. Sign in with your new password.
        </p>
      )}

      {message ? (
        <p className="mt-6 rounded-xl border border-[#e5b08c] bg-[#fff4e8] px-4 py-3 text-sm text-[#8a3f1e]">
          {message}
        </p>
      ) : null}

      <form action={signIn} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-[#3b312b]">Email</span>
          <input
            required
            name="email"
            type="email"
            autoComplete="email"
            className="mt-2 w-full rounded-xl border border-[#ead6c5] bg-white px-4 py-3 outline-none transition focus:border-[#a94720] focus:ring-4 focus:ring-[#a94720]/10"
          />
        </label>
        <div>
          <label htmlFor="signin-password" className="text-sm font-medium text-[#3b312b]">Password</label>
          <PasswordField id="signin-password" required autoComplete="current-password" />
          <div className="mt-2 text-right">
            <Link href="/forgot-password" className="inline-flex min-h-8 items-center text-sm font-semibold text-[#8a3f1e] underline hover:text-[#b94f22]">
              Forgot password?
            </Link>
          </div>
        </div>
        <button
          type="submit"
          className="w-full rounded-full bg-[#a94720] px-6 py-3 font-semibold text-white shadow-lg shadow-[#a94720]/20 transition hover:bg-[#b94f22]"
        >
          Sign in
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#67564c]">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-[#8a3f1e] hover:text-[#b94f22]">
          Create an account
        </Link>
      </p>
    </section>
  );
}
