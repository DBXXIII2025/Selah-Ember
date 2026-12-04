import { createRecoveryClient } from "@/lib/supabase/recovery";

export async function GET(request: Request) {
  const url = new URL(request.url);
  let destination = "/forgot-password?status=expired";
  const code = url.searchParams.get("code");

  if (code) {
    const recovery = await createRecoveryClient();
    const { data, error } = await recovery.supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session && "redirectType" in data && data.redirectType === "recovery") {
      recovery.saveCookies();
      destination = "/reset-password";
    }
  }

  // Keep the browser on the same origin even behind a reverse proxy.
  return new Response(null, {
    status: 303,
    headers: {
      Location: destination,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
