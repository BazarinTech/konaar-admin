'use client';

import { useActionState } from 'react';
import { signInStep } from '@/lib/session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

/**
 * Two steps: the password, then the six-digit code emailed to the
 * administrator. Whichever step the last answer named is the one shown: a
 * `challengeId` means the code step, none means the password.
 */
export function SignInForm() {
  const [state, action, pending] = useActionState(signInStep, {});

  if (state?.challengeId) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          We emailed a six-digit code to{' '}
          <span className="text-foreground font-medium">{state.sentTo ?? 'your address'}</span>. It works once,
          for ten minutes.
        </p>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="step" value="code" />
          <input type="hidden" name="challengeId" value={state.challengeId} />
          <input type="hidden" name="sentTo" value={state.sentTo ?? ''} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Sign-in code</Label>
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              autoFocus
              required
              className="text-center font-mono text-lg tracking-[0.4em]"
            />
          </div>
          {state.error ? <Alert>{state.error}</Alert> : null}
          {state.notice && !state.error ? <p className="text-muted-foreground text-sm">{state.notice}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? (
              <>
                <Spinner />
                Checking
              </>
            ) : (
              'Sign in'
            )}
          </Button>
        </form>
        <div className="flex items-center justify-between text-sm">
          <form action={action}>
            <input type="hidden" name="step" value="resend" />
            <input type="hidden" name="challengeId" value={state.challengeId} />
            <button
              type="submit"
              disabled={pending}
              className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline disabled:opacity-60"
            >
              Send another code
            </button>
          </form>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
          >
            Use a different account
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="step" value="password" />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="username" autoFocus required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state?.error ? <Alert>{state.error}</Alert> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Spinner />
            Checking
          </>
        ) : (
          'Continue'
        )}
      </Button>
    </form>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="text-destructive bg-destructive/10 border-destructive/20 rounded-md border px-3 py-2 text-sm"
    >
      {children}
    </p>
  );
}
