import { useEffect, useMemo, useState } from 'react';

interface Candidate {
  id: string;
  name: string;
  email: string;
  submissions: number;
  approved: number;
}
interface Feedback {
  _id: string;
  email: string;
  query: string;
  rating: number;
  useful: string;
  comment: string;
  createdAt: string;
}

export default function AdminCampaign() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [preview, setPreview] = useState<{ subject: string; body: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/campaign/candidates').then((r) => (r.ok ? r.json() : Promise.reject())),
      fetch('/api/admin/campaign/feedback').then((r) => (r.ok ? r.json() : Promise.reject())),
      fetch('/api/admin/campaign/email-preview').then((r) => (r.ok ? r.json() : Promise.reject())),
    ])
      .then(([c, f, p]) => {
        setCandidates(c.data || []);
        setSelected(new Set((c.data || []).map((x: Candidate) => x.id)));
        setFeedback(f.data || []);
        setPreview(p);
      })
      .catch(() => setError('Failed to load campaign data.'));
  }, []);

  const chosen = useMemo(() => candidates.filter((c) => selected.has(c.id)), [candidates, selected]);
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 100) next.add(id);
      return next;
    });

  return (
    <div className="space-y-8 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">Creator feedback campaign</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Genuine creators only: approved listing, no disposable/spam/bulk-submitter emails, one per inbox, max 3 per domain. Cap 100.
          <strong> Preview only — no send button.</strong> Bulk email goes out only after Hanish approves this exact list.
        </p>
        {error && <p className="mt-2 font-medium text-red-600" role="alert">{error}</p>}
      </div>

      <section>
        <h2 className="text-lg font-semibold">Recipients ({chosen.length}/100 selected of {candidates.length})</h2>
        <div className="mt-3 max-h-96 overflow-auto rounded-2xl border border-black/10 dark:border-white/15">
          {candidates.map((c) => (
            <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-black/5 px-3 py-2 last:border-0 dark:border-white/10">
              <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="h-5 w-5 accent-amber-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name || c.email}</span>
                <span className="block truncate text-sm text-zinc-500">{c.email}</span>
              </span>
              <span className="text-sm text-zinc-500">{c.approved} approved · {c.submissions} submitted</span>
            </label>
          ))}
          {!candidates.length && !error && <p className="p-4 text-sm">No genuine creators found yet.</p>}
        </div>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(chosen.map((c) => c.email).join(', '))}
          className="mt-3 min-h-11 rounded-full border border-black/15 px-4 py-2 text-sm font-medium transition active:scale-95 dark:border-white/20"
        >
          Copy selected emails for approval
        </button>
      </section>

      {preview && (
        <section>
          <h2 className="text-lg font-semibold">Email preview</h2>
          <div className="mt-3 rounded-2xl border border-black/10 p-4 dark:border-white/15">
            <p className="font-semibold">{preview.subject}</p>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6">{preview.body}</pre>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold">Feedback received ({feedback.length})</h2>
        <div className="mt-3 space-y-3">
          {feedback.map((f) => (
            <article key={f._id} className="rounded-2xl border border-black/10 p-4 dark:border-white/15">
              <p className="font-medium">{f.rating}★ · {f.useful} · <span className="text-zinc-500">{f.email}</span></p>
              {f.query && <p className="mt-1 text-sm">Asked: {f.query}</p>}
              {f.comment && <p className="mt-1 text-sm">{f.comment}</p>}
            </article>
          ))}
          {!feedback.length && <p className="text-sm text-zinc-500">None yet.</p>}
        </div>
      </section>
    </div>
  );
}
