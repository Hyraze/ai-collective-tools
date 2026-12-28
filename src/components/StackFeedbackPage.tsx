import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function StackFeedbackPage() {
  const { user, loading } = useAuth();
  const [query, setQuery] = useState('');
  const [rating, setRating] = useState(0);
  const [useful, setUseful] = useState('');
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const res = await fetch('/api/feedback/stack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, rating, useful, comment }),
    }).catch(() => null);
    setState(res?.ok ? 'done' : 'error');
  }

  const pill = (active: boolean) =>
    `min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition active:scale-95 ${
      active
        ? 'border-amber-500 bg-amber-500 text-black'
        : 'border-black/15 hover:border-amber-500/60 dark:border-white/20'
    }`;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="text-3xl font-bold">Was the stack useful?</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-300">
        Try a broad job on the{' '}
        <Link className="font-semibold text-amber-700 underline dark:text-amber-300" to="/">
          homepage
        </Link>{' '}
        first — like “I want to start a faceless YouTube channel” — then be blunt here. 2 minutes.
      </p>

      {loading ? null : !user ? (
        <p className="mt-8 rounded-2xl border border-black/10 p-5 dark:border-white/15">
          <Link className="font-semibold text-amber-700 underline dark:text-amber-300" to="/login?next=/feedback/stack">
            Log in
          </Link>{' '}
          so we know feedback comes from real creators.
        </p>
      ) : state === 'done' ? (
        <p className="mt-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 font-medium" role="status">
          Got it — thank you. Blunt feedback is exactly what we need. 🐱
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-6">
          <label className="block">
            <span className="font-medium">What job did you ask?</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={300}
              placeholder="I want to start a faceless YouTube channel"
              className="mt-2 min-h-11 w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-amber-500 dark:border-white/20"
            />
          </label>

          <fieldset>
            <legend className="font-medium">Rate the stack</legend>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-pressed={rating === n} onClick={() => setRating(n)} className={pill(rating === n)}>
                  {n}★
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-medium">Would you actually use it?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ['yes', 'Yes'],
                ['partly', 'Partly'],
                ['no', 'No'],
              ].map(([v, label]) => (
                <button key={v} type="button" aria-pressed={useful === v} onClick={() => setUseful(v)} className={pill(useful === v)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block">
            <span className="font-medium">What was wrong or missing?</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={2000}
              rows={4}
              className="mt-2 w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-amber-500 dark:border-white/20"
            />
          </label>

          {state === 'error' && (
            <p className="text-sm font-medium text-red-600" role="alert">
              Couldn't save — pick a rating and usefulness, then try again.
            </p>
          )}
          <button
            disabled={state === 'sending' || !rating || !useful}
            className="min-h-11 w-full rounded-full bg-amber-500 px-5 py-3 font-semibold text-black transition active:scale-[0.98] disabled:opacity-40"
          >
            {state === 'sending' ? 'Sending…' : 'Send feedback'}
          </button>
        </form>
      )}
    </main>
  );
}
