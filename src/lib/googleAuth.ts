/** Google sign-in is offered only when its keys are set (see `src/lib/auth.ts`). Server-only. */
export function googleSignInEnabled() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
