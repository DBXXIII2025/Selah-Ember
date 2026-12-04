import { createHash } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { expect, test } from "@playwright/test";

const email = "recovery-test@example.test";
const oldPassword = "Previous-passphrase-43";
const newPassword = "Replacement-passphrase-71";

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString()) as Record<string, string>;
}

test("email recovery preserves the link on resend, resets the password, then allows sign-in", async ({ page, browser }) => {
  test.skip(
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321" ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== "ci-anon-key" ||
      Boolean(process.env.PLAYWRIGHT_BASE_URL),
    "Runs only against the isolated CI auth fixture, not real accounts.",
  );
  test.setTimeout(90_000);

  const user = {
    id: "5d64c76f-ec39-45e4-a01b-d15c47cc61c7",
    email, aud: "authenticated", role: "authenticated",
    email_confirmed_at: "2026-01-01T00:00:00Z", created_at: "2026-01-01T00:00:00Z",
    app_metadata: { provider: "email" }, user_metadata: { display_name: "Recovery Tester" },
  };
  const profile = { id: user.id, user_id: user.id, display_name: "Recovery Tester", username: null, role: "member" };
  const session = {
    access_token: "fixture-access-token", refresh_token: "fixture-refresh-token",
    token_type: "bearer", expires_in: 3600, user,
  };
  let currentPassword = oldPassword;
  let challenge: string | undefined;
  let emailLink: URL | undefined;
  let used = false;
  let requests = 0;
  const server = createServer(async (request, response) => {
    const url = new URL(request.url!, "http://127.0.0.1");
    const json = (value: unknown, status = 200) => {
      response.writeHead(status, { "Content-Type": "application/json", Connection: "close" });
      response.end(JSON.stringify(value));
    };

    try {
      if (url.pathname === "/auth/v1/recover" && request.method === "POST") {
        const body = await readBody(request);
        if (body.email !== email) return json({ code: "user_not_found", msg: "Not found" }, 404);
        requests++;
        if (requests > 1) return json({ code: "over_email_send_rate_limit", msg: "Wait before resending" }, 429);
        challenge = body.code_challenge;
        emailLink = new URL(url.searchParams.get("redirect_to")!);
        emailLink.searchParams.set("code", "fixture-email-code");
        return json({});
      }
      if (url.pathname === "/auth/v1/token" && request.method === "POST") {
        const body = await readBody(request);
        if (url.searchParams.get("grant_type") === "pkce") {
          if (used || body.auth_code !== "fixture-email-code" || !body.code_verifier ||
              createHash("sha256").update(body.code_verifier).digest("base64url") !== challenge) {
            return json({ code: "flow_state_not_found", msg: "Invalid code or verifier" }, 400);
          }
          used = true;
          return json(session);
        }
        if (body.email === email && body.password === currentPassword) return json(session);
        return json({ code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
      }
      if (url.pathname === "/auth/v1/user") {
        if (request.headers.authorization !== "Bearer fixture-access-token") {
          return json({ code: "session_not_found", msg: "Unauthorized" }, 401);
        }
        if (request.method === "PUT") currentPassword = (await readBody(request)).password;
        return json(user);
      }
      if (url.pathname === "/auth/v1/logout") {
        response.writeHead(204).end();
        return;
      }
      if (url.pathname === "/rest/v1/profiles") {
        if (request.method === "POST") {
          response.writeHead(201).end();
          return;
        }
        if (request.headers.accept?.includes("pgrst.object")) return json(profile);
        return json([]);
      }
      return json([]);
    } catch {
      return json({ message: "Unexpected fixture request" }, 500);
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(54321, "127.0.0.1", resolve);
  });

  try {
    await page.goto("/reset-password");
    await expect(page).toHaveURL(/\/forgot-password\?status=expired$/);
    await page.goto("/signin");
    await page.getByRole("link", { name: "Forgot password?" }).click();

    const requestLink = async (address: string) => {
      await page.getByRole("textbox", { name: "Account email" }).fill(address);
      await page.getByRole("button", { name: "Send reset link" }).click();
      await expect(page.getByRole("status")).toContainText("If an account uses that email");
    };

    await requestLink("unknown@example.test");
    await page.goto("/forgot-password");
    await requestLink(email);
    expect(emailLink?.pathname).toBe("/auth/recovery");
    const callbackUrl = new URL(emailLink!.pathname + emailLink!.search, page.url()).href;
    await page.goto("/forgot-password");
    await requestLink(email);
    expect(requests).toBe(2);

    const otherBrowser = await browser.newContext();
    try {
      const otherPage = await otherBrowser.newPage();
      await otherPage.goto(callbackUrl);
      await expect(otherPage).toHaveURL(/\/forgot-password\?status=expired$/);
    } finally {
      await otherBrowser.close();
    }

    await page.goto(callbackUrl);
    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();

    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirm new password").fill(oldPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "The passwords do not match" })).toBeVisible();
    expect(currentPassword).toBe(oldPassword);

    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirm new password").fill(newPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByRole("status")).toContainText("Password updated");
    expect(currentPassword).toBe(newPassword);

    await page.goto(callbackUrl);
    await expect(page).toHaveURL(/\/forgot-password\?status=expired$/);
    await page.goto("/signin");

    const signIn = async (password: string) => {
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
    };
    await signIn(oldPassword);
    await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
    await signIn(newPassword);
    await expect(page).toHaveURL(/\/community$/);
    await expect(page.getByRole("heading", { level: 1, name: "Selah Ember Community" })).toBeVisible();
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
