'use client';

import { signIn } from 'next-auth/react';

export function SignInButton() {
  return (
    <button
      onClick={() => signIn('github')}
      className="rounded-lg bg-neutral-800 px-6 py-3 font-medium text-neutral-100 transition hover:bg-neutral-700"
    >
      Sign in with GitHub
    </button>
  );
}
