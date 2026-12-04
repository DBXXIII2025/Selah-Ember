# Password recovery rollout

1. In the Selah Ember Supabase project, confirm **Authentication → URL Configuration** has the correct Site URL (`https://selahember.com`) and that `https://selahember.com/auth/recovery` is allowed. Keep existing signup callbacks. Use an exact, separate URL for any authorized staging environment.
2. Confirm Auth SMTP is configured for delivery to real users and the **Reset Password** template links to `{{ .ConfirmationURL }}`. Disable email-provider click tracking for Auth links. The application uses Supabase's same-browser PKCE recovery: open the newest link in the browser that requested it.
3. Before production merge, use a staging test account and inbox. Open Sign in → Forgot password, request the link, open the delivered link, and update the password. Sign in successfully with the new password and confirm the old one fails. Check that a reused/expired link goes back to the request form, and repeat the test on a mobile browser.
4. Keep Supabase's built-in rate limits. A throttled request keeps the last successful verifier instead of invalidating the working email. Existing sign-in, signup, and profile provisioning are unchanged.

The Playwright suite uses an isolated fake Supabase endpoint and exercises the web application; it does not verify hosted SMTP or production redirect settings.
