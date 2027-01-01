import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import { isLoginPath, loginUrlFor } from '@/lib/login-redirect';

// All requests go to the same origin via the Next.js proxy rewrite.
// HttpOnly cookies are sent automatically — no manual Authorization header needed.
// CSRF: BE writes a non-httpOnly XSRF-TOKEN cookie; axios echoes its value back
// in the X-XSRF-TOKEN header on state-changing requests (double-submit pattern).
const api = axios.create({
  baseURL: '/',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

declare module 'axios' {
  // Declaration merging: the rule sees a new, unused interface.
  // eslint-disable-next-line no-unused-vars
  interface AxiosRequestConfig {
    /**
     * This request's 401 means "the credential in the body is wrong" — a
     * sign-in code, a reset/verify/invitation token — not "the session
     * expired". Refreshing there is meaningless: the refresh error replaced
     * the real one ("No refresh token provided" for a mistyped code), a failed
     * refresh bounced token links to /login, and a successful one replayed the
     * guess so it counted twice against the attempt limit. Marked at the call
     * site so the hook that knows what its 401 means is the one that says so.
     */
    skipAuthRefresh?: boolean;
  }
}

let isRefreshing = false;

/**
 * Requests that 401'd while a token refresh was already in flight. Each entry
 * holds *both* outcomes: the queue has to be able to fail, not just succeed.
 * Previously it stored only a resolve callback, so when the refresh itself
 * failed the queue was discarded and every promise waiting on it never
 * settled — the awaiting components hung forever with their `finally`
 * cleanup (spinners, submit locks) never running. The `location.href` redirect
 * usually papered over it, but navigation is asynchronous and the app keeps
 * rendering until it commits.
 */
let queue: Array<{ retry: () => void; fail: (_reason: unknown) => void }> = [];

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Email-not-verified gate: BE returns 403 with code=EMAIL_NOT_VERIFIED
    // when an annotated endpoint is hit by an unverified user. Surface this
    // globally via a window event so any listening UI (banner, toast) can
    // react without each call site needing its own handler.
    if (error.response?.status === 403 && error.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
      const message =
        typeof error.response.data?.error === 'string'
          ? error.response.data.error
          : 'Please verify your email before performing this action.';
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('app:email-not-verified', { detail: { message } }));
      }
      throw error;
    }

    // Plan gate: BE answers 402 with code=PLAN_UPGRADE_REQUIRED and a details
    // object naming the capability and the cheapest plan that grants it. Raised
    // globally through a window event, the same way the email gate above is,
    // because this is the one moment the photographer has actually *tried* to
    // use the feature — the point where an upgrade prompt answers a question
    // they just asked, rather than interrupting one they did not. Without this
    // every gated action failed into a generic error banner.
    if (error.response?.status === 402 && error.response?.data?.code === 'PLAN_UPGRADE_REQUIRED') {
      const data = error.response.data;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app:plan-upgrade-required', {
            detail: {
              // The server's own answer, preferred over anything the client
              // computes: `lib/plan-gate` is a copy of the tier config and this
              // is the config itself.
              capability: data?.details?.capability,
              requiredPlan: data?.details?.requiredPlan,
            },
          })
        );
      }
      throw error;
    }

    if (error.response?.status !== 401 || original._retry || original.skipAuthRefresh) {
      throw error;
    }

    // Endpoints that must never trigger a refresh, because refreshing is
    // either meaningless or recursive there. Deliberately an exact list and
    // not an `/api/auth/` prefix: `/api/auth/me` runs on every page load and
    // is the single most likely place to meet an expired token, so excluding
    // the whole prefix meant the one call that should refresh never did.
    const NO_REFRESH = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/refresh',
      '/api/auth/logout',
    ];
    // Compared without the query string, and exactly: a prefix match let
    // `/api/auth/logout` swallow `/api/auth/logout-all`, which does need a
    // fresh token to end every session.
    const path = original.url?.split('?')[0];
    if (path && NO_REFRESH.includes(path)) {
      throw error;
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queue.push({
          // Mark the retry so a second 401 can't send it back through the
          // refresh flow and loop.
          retry: () => {
            original._retry = true;
            resolve(api(original));
          },
          fail: reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      // No body needed — the refresh_token httpOnly cookie is sent automatically
      await api.post('/api/auth/refresh');
      const waiting = queue;
      queue = [];
      waiting.forEach((entry) => entry.retry());
      return api(original);
    } catch (refreshError) {
      // Settle the queue before redirecting: every waiter must reject so its
      // caller's catch/finally runs, rather than being dropped mid-flight.
      const waiting = queue;
      queue = [];
      waiting.forEach((entry) => entry.fail(refreshError));
      useAuthStore.getState().clearUser();
      redirectToSignIn();
      throw refreshError;
    } finally {
      isRefreshing = false;
    }
  }
);

/**
 * Send a user whose session could not be renewed to the right sign-in screen,
 * with somewhere to come back to.
 *
 * This used to be `location.href = '/login'`, which got two things wrong. A
 * client has no password, so the photographer form was a dead end for them —
 * and the page they were on was thrown away, so signing back in dropped them on
 * a dashboard instead of the booking they had open.
 *
 * Already on a sign-in screen: leave it alone. Navigating there again would
 * reload the form under whatever the user is typing, and on `/login` itself the
 * failing request is usually the one that is *about* to sign them in.
 */
function redirectToSignIn(): void {
  if (typeof globalThis.location === 'undefined') return;

  // Defaulted rather than assumed: a real browser always supplies these, but a
  // throw here would happen inside the interceptor's catch and would replace
  // the refresh failure the caller is waiting on with a TypeError.
  const pathname = globalThis.location.pathname || '/';
  const search = globalThis.location.search || '';
  if (isLoginPath(pathname)) return;

  globalThis.location.href = loginUrlFor(pathname, search);
}

export default api;
