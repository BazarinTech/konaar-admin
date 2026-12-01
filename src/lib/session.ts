'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError, TOKEN_COOKIE } from './api';

export interface Admin {
  id: string;
  email: string;
  name: string;
  roles: string[];
  status: string;
  lastLoginAt: string | null;
}

/**
 * Eight hours, to match the API's own token lifetime.
 *
 * A cookie that outlives the token it carries produces the worst version of
 * this: a console that looks signed in and fails on every request.
 */
const MAX_AGE_SECONDS = 8 * 60 * 60;

export interface SignInState {
  error?: string;
  /** Set once the password is accepted: the code step is next. */
  challengeId?: string;
  /** Where the code went, masked: `a••••@konaar.com`. */
  sentTo?: string;
  notice?: string;
}

/** Step one: email and password. On success a code is emailed. */
export async function signIn(
  _state: SignInState | undefined,
  form: FormData,
): Promise<SignInState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  try {
    const res = await api<{ challengeId: string; email: string }>(
      '/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        anonymous: true,
      },
    );
    return { challengeId: res.challengeId, sentTo: res.email };
  } catch (err) {
    return { error: failure(err) };
  }
}

/** Step two: the six-digit code from the email. Sets the session. */
export async function verifyCode(
  state: SignInState | undefined,
  form: FormData,
): Promise<SignInState> {
  const challengeId = String(form.get('challengeId') ?? '');
  const sentTo = String(form.get('sentTo') ?? '') || state?.sentTo;
  state = { ...state, sentTo, notice: undefined };
  const code = String(form.get('code') ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) {
    return { ...state, challengeId, error: 'Enter the six-digit code from the email.' };
  }
  try {
    const { token } = await api<{ token: string; admin: Admin }>(
      '/admin/auth/verify',
      {
        method: 'POST',
        body: JSON.stringify({ challengeId, code }),
        anonymous: true,
      },
    );
    (await cookies()).set(TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: MAX_AGE_SECONDS,
    });
  } catch (err) {
    const message = failure(err);
    // An expired or exhausted challenge sends them back to the password.
    const over = err instanceof ApiError && /expired|Sign in again/i.test(message);
    return over ? { error: message } : { ...state, challengeId, error: message };
  }
  redirect('/');
}

/** Another code for the same sign-in. */
export async function resendCode(
  state: SignInState | undefined,
  form: FormData,
): Promise<SignInState> {
  const challengeId = String(form.get('challengeId') ?? '');
  try {
    const res = await api<{ email: string }>('/admin/auth/resend', {
      method: 'POST',
      body: JSON.stringify({ challengeId }),
      anonymous: true,
    });
    return { challengeId, sentTo: res.email, notice: 'A new code is on its way.' };
  } catch (err) {
    return { ...state, challengeId, error: failure(err) };
  }
}

/**
 * The sign-in form's one action: the hidden `step` field says which step the
 * form is on, and the state it returns says which step comes next.
 */
export async function signInStep(
  state: SignInState | undefined,
  form: FormData,
): Promise<SignInState> {
  const step = String(form.get('step') ?? 'password');
  if (step === 'code') return verifyCode(state, form);
  if (step === 'resend') return resendCode(state, form);
  return signIn(state, form);
}

function failure(err: unknown): string {
  return err instanceof ApiError ? err.message : 'The API could not be reached. Try again.';
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect('/login');
}

/** The signed-in administrator, or a redirect to sign in. */
export async function currentAdmin(): Promise<Admin> {
  try {
    return await api<Admin>('/admin/me');
  } catch {
    redirect('/login');
  }
}
