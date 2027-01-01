import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { TranslationKey } from '@/lib/i18n';
import { useAuthStore, type AuthUser } from '@/store/authStore';
import { useLangStore, type Lang } from '@/store/langStore';

/**
 * Sessions, sign-up and the signed-in account.
 *
 * <p>The signed-in user lives in `authStore`, not in the query cache — nearly
 * every screen reads it from there, synchronously. So for these hooks the
 * store is the cache: a mutation that returns the user writes it there.
 *
 * <p>Whenever the session changes hands — sign in, sign up, a password reset,
 * an accepted invitation, sign out — every cached query is dropped. The app
 * moves between them with client-side navigation, so the cache outlives the
 * session: without this, a studio that signed in on the same tab as another
 * saw that studio's bookings, leads and invoices until each list refetched.
 */

export function sessionUserKey() {
  return ['auth', 'me'] as const;
}

/** Drops every query (not the mutations, whose callbacks may still be running). */
function useForgetSession() {
  const qc = useQueryClient();
  return () => qc.removeQueries();
}

/**
 * Who is signed in, read from the cookies' session. Mirrored into `authStore`.
 * Not retried: a 401 means signed out, and asking again only delays the redirect.
 */
export function useSessionUser(enabled = true) {
  const setUser = useAuthStore((s) => s.setUser);
  const query = useQuery({
    queryKey: sessionUserKey(),
    enabled,
    retry: false,
    queryFn: async () => (await api.get<AuthUser>('/api/auth/me')).data,
  });
  useEffect(() => {
    if (query.data) setUser(query.data);
  }, [query.data, setUser]);
  return query;
}

function useSignedIn() {
  const forget = useForgetSession();
  const setUser = useAuthStore((s) => s.setUser);
  return (user: AuthUser) => {
    forget();
    setUser(user);
  };
}

export function useLogin() {
  const signedIn = useSignedIn();
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) =>
      (await api.post<AuthUser>('/api/auth/login', input)).data,
    onSuccess: signedIn,
  });
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  subdomain: string;
  role: 'PHOTOGRAPHER';
  /** Null applies the backend's STARTER default. */
  plan: string | null;
}

/**
 * Sends the page's language with the sign-up: the verification email goes out
 * straight away, written in it.
 */
export function useRegister() {
  const signedIn = useSignedIn();
  return useMutation({
    mutationFn: async (input: RegisterInput) =>
      (
        await api.post<AuthUser>('/api/auth/register', {
          ...input,
          language: useLangStore.getState().lang,
        })
      ).data,
    onSuccess: signedIn,
  });
}

/**
 * Best-effort: resolves even when the request fails, because local state has
 * to be cleared either way. Clearing the user is left to the caller, after it
 * has navigated away — otherwise the layout's session read refires against
 * cookies that are already gone.
 */
export function useLogout() {
  const forget = useForgetSession();
  return useMutation({
    mutationFn: async () => {
      try {
        await api.post('/api/auth/logout');
      } catch {
        /* signed out locally regardless */
      }
    },
    onSettled: forget,
  });
}

/**
 * Signs out every device, this one included. Not best-effort like
 * `useLogout`: when it fails the other devices are still signed in, and the
 * user has to be told rather than shown a sign-in screen that suggests it
 * worked. Clearing the user is the caller's, after navigating away — the same
 * reason as `useLogout`.
 */
export function useLogoutEverywhere() {
  const forget = useForgetSession();
  return useMutation({
    mutationFn: async () => {
      await api.post('/api/auth/logout-all');
    },
    onSuccess: forget,
  });
}

export interface SubdomainAvailability {
  subdomain: string;
  available: boolean;
  reason: 'RESERVED' | 'TAKEN' | 'INVALID' | null;
}

/**
 * Advisory only — register still enforces uniqueness — so it is keyed by the
 * name asked about, and a slow answer for a name already typed past can never
 * be shown for the current one. Null asks nothing.
 */
export function useSubdomainAvailability(subdomain: string | null) {
  return useQuery({
    queryKey: ['auth', 'subdomain-available', subdomain] as const,
    enabled: subdomain !== null,
    retry: false,
    queryFn: async () =>
      (
        await api.get<SubdomainAvailability>('/api/auth/subdomain-available', {
          params: { subdomain },
        })
      ).data,
  });
}

/**
 * For the endpoints whose 401 means the code or token in the body is wrong,
 * not that the session expired — see `skipAuthRefresh` in `lib/api`.
 */
const NO_REFRESH = { skipAuthRefresh: true } as const;

/** Answers 204 whether or not the address exists — see the forgot-password screen. */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => api.post('/api/auth/password/forgot', { email }),
  });
}

/**
 * Sets the new password and signs in: the API ends every earlier session and
 * answers with the new one, as sign-in does.
 */
export function useResetPassword() {
  const signedIn = useSignedIn();
  return useMutation({
    // A missing token is sent as-is; the API answers 401, which the screen
    // shows as "this link is no longer usable".
    mutationFn: async (input: { token: string | null; password: string }) =>
      (await api.post<AuthUser>('/api/auth/password/reset', input, NO_REFRESH)).data,
    onSuccess: signedIn,
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => api.post('/api/auth/verify-email', { token }, NO_REFRESH),
  });
}

export function useResendVerification() {
  return useMutation({ mutationFn: () => api.post('/api/auth/resend-verification') });
}

/** Mirrors `InvitationPreviewResponse` on the API. */
export interface InvitationPreview {
  studioName: string;
  email: string;
}

/**
 * Expired, spent and unknown tokens answer identically by design, so any
 * failure is "this link is no longer usable" — and not worth retrying.
 */
export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: ['invitations', token] as const,
    enabled: token !== '',
    retry: false,
    queryFn: async () =>
      (
        await api.get<InvitationPreview>('/api/public/invitations', {
          params: { token },
          ...NO_REFRESH,
        })
      ).data,
  });
}

/** Creates the colleague's account and signs them in, as sign-up does. */
export function useAcceptInvitation() {
  const signedIn = useSignedIn();
  return useMutation({
    mutationFn: async (input: { token: string; fullName: string; password: string }) =>
      (await api.post<AuthUser>('/api/public/invitations/accept', input, NO_REFRESH)).data,
    onSuccess: signedIn,
  });
}

/**
 * A client's sign-in code, mailed. Used for the first request and every resend.
 * The email is written in the page's language, sent along.
 */
export function useRequestLoginCode() {
  return useMutation({
    // Without a subdomain the server finds the studios that know the address
    // and emails a code for each (sign-in by email).
    mutationFn: (input: { email: string; subdomain: string | null; fullName: string | null }) =>
      api.post('/api/auth/customer/login-code/request', {
        ...input,
        language: useLangStore.getState().lang,
      }),
  });
}

/**
 * The session lands as cookies on this response; the caller follows it with a
 * full navigation, which also starts the next session's cache from nothing.
 */
export function useVerifyLoginCode() {
  return useMutation({
    mutationFn: (input: { email: string; subdomain: string | null; code: string }) =>
      api.post<{ tenant?: { subdomain?: string } }>(
        '/api/auth/customer/login-code/verify',
        input,
        NO_REFRESH
      ),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (input: {
      fullName?: string;
      subdomain?: string;
      avatarUrl?: string;
      language?: Lang;
    }) => (await api.patch<AuthUser>('/api/auth/me', input)).data,
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(sessionUserKey(), user);
    },
  });
}

/**
 * An avatar upload failure with a translatable cause. The steps below throw
 * one rather than a sentence: the screen used to throw translated messages and
 * then read only the API's own, so "storage is unavailable" and "the upload
 * failed" never reached anyone — every failure said the same generic thing.
 */
export class AvatarUploadError extends Error {
  constructor(readonly key: TranslationKey) {
    super(key);
    this.name = 'AvatarUploadError';
  }
}

/**
 * Presign, PUT straight to storage, then store the object key on the profile.
 * The key, never the view URL: that is a pre-signed GET that expires with
 * app.r2.presigned-expiry-minutes, so saving it turned every avatar into a 403
 * an hour after upload. The backend re-signs the key on every read instead.
 */
export function useUploadAvatar() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (file: File) => {
      const contentType = file.type || 'image/jpeg';
      const { data: presign } = await api.post<{
        uploadUrl: string;
        viewUrl: string;
        r2Key: string;
        // The type the URL was signed with, which may differ from what we asked
        // for (the API canonicalises image/jpg to image/jpeg). Content-Type is
        // a signed header on the presigned PUT, so the upload must send this.
        contentType: string;
      }>(
        `/api/auth/me/avatar/presign?contentType=${encodeURIComponent(contentType)}` +
          // Signed into the URL as Content-Length, which is what stops a
          // presigned PUT from being an unbounded write.
          `&fileSizeBytes=${file.size}`
      );
      if (!presign.uploadUrl || !presign.r2Key) {
        throw new AvatarUploadError('settings.account.storageUnavailable');
      }
      const uploaded = await fetch(presign.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': presign.contentType },
        body: file,
      });
      if (!uploaded.ok) throw new AvatarUploadError('settings.account.uploadFailed');
      return (await api.patch<AuthUser>('/api/auth/me', { avatarUrl: presign.r2Key })).data;
    },
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(sessionUserKey(), user);
    },
  });
}
