'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PikoMark } from '@/components/PikoMark';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const [name, setName] = useState('');
  const [venueName, setVenueName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup' ? { name, venueName, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Something went wrong.');
      } else {
        window.location.href = '/dashboard';
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner@buna.et', password: 'piko1234' }),
      });
      if (res.ok) window.location.href = '/dashboard';
      else setError('Could not open demo workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-[350px] flex flex-col items-center text-center">
        <Link href="/" className="mb-7">
          <PikoMark size={32} />
        </Link>

        <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-[#111111]">
          {mode === 'signup' ? 'Create your venue page' : 'Owner Portal'}
        </h1>
        <p className="mt-1.5 text-[14px] text-[#6E6E73]">
          {mode === 'signup'
            ? 'Go live across all your tables in under 5 minutes.'
            : 'Update prices, payment accounts, and view passive table analytics.'}
        </p>

        <form onSubmit={submit} className="w-full mt-6 space-y-2.5 text-left">
          {mode === 'signup' && (
            <>
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Café or Restaurant Name"
                className="w-full h-11 px-4 rounded-full border border-black/[0.14] text-[14px] focus:outline-none focus:border-black/35"
              />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Full Name"
                className="w-full h-11 px-4 rounded-full border border-black/[0.14] text-[14px] focus:outline-none focus:border-black/35"
              />
            </>
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full h-11 px-4 rounded-full border border-black/[0.14] text-[14px] focus:outline-none focus:border-black/35"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full h-11 px-4 rounded-full border border-black/[0.14] text-[14px] focus:outline-none focus:border-black/35"
          />

          {error && <p className="text-[13px] text-rose-600 px-2 pt-1">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="piko-press w-full h-11 mt-1 rounded-full bg-[#E11D48] text-white text-[14.5px] font-semibold hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
              ? 'Create Piko Page'
              : 'Sign in'}
          </button>
        </form>

        {mode === 'login' && (
          <button
            type="button"
            onClick={loginDemo}
            disabled={loading}
            className="piko-press mt-3 w-full h-11 rounded-full bg-[#F5F5F7] text-[#111111] text-[13.5px] font-medium hover:bg-[#ECEEF1] cursor-pointer"
          >
            Try Demo Café (Buna &amp; Co.)
          </button>
        )}

        <div className="mt-6 text-[13.5px] text-[#6E6E73]">
          {mode === 'login' ? (
            <>
              New to Piko?{' '}
              <Link href="/signup" className="font-semibold text-[#111111] hover:underline">
                Create a venue
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link href="/dashboard" className="font-semibold text-[#111111] hover:underline">
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
