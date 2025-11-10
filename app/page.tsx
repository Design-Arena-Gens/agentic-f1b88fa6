"use client";

import { useState } from 'react';
import CopyButton from '../components/CopyButton';

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState('');
  const [extracted, setExtracted] = useState<any | null>(null);

  async function generate() {
    setLoading(true);
    setPrompt('');
    setError('');
    setExtracted(null);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() || undefined, html: html.trim() || undefined }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || 'Failed to generate');
      }
      const data = await res.json();
      setPrompt(data.prompt);
      setExtracted(data.extracted ?? null);
    } catch (e: any) {
      setError(e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">A?Z Master Prompt Generator</h1>
        <p className="text-slate-600">Enter a website URL to auto-extract visible elements and produce a single comprehensive prompt that lists every feature and function by name. If fetching fails, paste page HTML/content below.</p>
      </header>

      <section className="grid gap-4">
        <label className="block">
          <span className="block text-sm font-medium text-slate-700">Website URL (optional if you paste HTML)</span>
          <input
            type="url"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700">Page HTML or visible text (fallback)</span>
          <textarea
            placeholder="Paste the page HTML or visible text here if direct fetch is blocked"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={10}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 font-mono"
          />
        </label>
        <button
          onClick={generate}
          disabled={loading}
          className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Generating?' : 'Generate Master Prompt'}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </section>

      {prompt && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Generated Prompt</h2>
            <CopyButton text={prompt} />
          </div>
          <textarea value={prompt} readOnly rows={18} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 shadow-sm font-mono" />
        </section>
      )}

      {extracted && (
        <section className="space-y-2">
          <h3 className="text-lg font-semibold">Extracted Summary</h3>
          <pre className="overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">{JSON.stringify(extracted, null, 2)}</pre>
        </section>
      )}

      <footer className="pt-4 text-center text-xs text-slate-500">
        Built for rapid A?Z prompt creation from real sites.
      </footer>
    </main>
  );
}
