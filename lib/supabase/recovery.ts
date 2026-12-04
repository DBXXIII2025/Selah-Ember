import "server-only";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSiteUrl } from "@/lib/site-url";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";
import { fetchWithSupabaseTimeout } from "./fetch";

const STORAGE_KEY = "selah-password-recovery";
const COOKIE_LIFETIME = 30 * 60;

export async function createRecoveryClient() {
  const jar = await cookies();
  const pending = new Map<string, { value: string; options: CookieOptions }>();
  const cookieSettings = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: new URL(getSiteUrl()).protocol === "https:",
    path: "/",
  };
  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookieOptions: { name: STORAGE_KEY, ...cookieSettings },
    global: { fetch: fetchWithSupabaseTimeout },
    cookies: {
      getAll() {
        const current = new Map(jar.getAll().map(({ name, value }) => [name, value]));
        for (const [name, { value, options }] of pending) {
          if (options.maxAge === 0) current.delete(name);
          else current.set(name, value);
        }
        return Array.from(current, ([name, value]) => ({ name, value }));
      },
      setAll(values) {
        for (const { name, value, options } of values) pending.set(name, { value, options });
      },
    },
  });

  return {
    supabase,
    saveCookies() {
      for (const [name, { value, options }] of pending) {
        jar.set(name, value, {
          ...options,
          ...cookieSettings,
          maxAge: options.maxAge === 0 ? 0 : COOKIE_LIFETIME,
        });
      }
    },
    clearCookies() {
      for (const { name } of jar.getAll()) {
        if (name === STORAGE_KEY || /^selah-password-recovery\.\d+$/.test(name)) {
          jar.set(name, "", { ...cookieSettings, maxAge: 0 });
        }
      }
    },
  };
}
