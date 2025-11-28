"use client";

import { useMemo, useState } from "react";

type SearchResult = {
  paper_id: string;
  title: string | null;
  summary: string | null;
  published: string | null;
  distance: number;
};

type SearchResponse = {
  query: string;
  top_k: number;
  count: number;
  results: SearchResult[];
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://scientific-ingest-537415127848.us-west1.run.app";

const INGEST_ENDPOINTS = {
  arxiv: `${API_BASE_URL}/ingest/arxiv`,
  osti: `${API_BASE_URL}/ingest/osti`,
  "nasa-exoplanet": `${API_BASE_URL}/ingest/nasa-exoplanet`,
};

type IngestTarget = keyof typeof INGEST_ENDPOINTS;

const defaultQuery = "quantum plasma confinement stability";

export default function Home() {
  const [query, setQuery] = useState(defaultQuery);
  const [topK, setTopK] = useState(10);
  const [isSearching, setIsSearching] = useState(false);
  const [ingestLoading, setIngestLoading] = useState<IngestTarget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async () => {
    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, top_k: topK }),
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(
          `Search request failed (${response.status}): ${
            responseText || response.statusText
          }`,
        );
      }

      let data: SearchResponse;
      try {
        data = JSON.parse(responseText) as SearchResponse;
      } catch {
        throw new Error(
          `Invalid JSON from search API: ${responseText.slice(0, 200)}`,
        );
      }

      setResults(data.results);
      setHasSearched(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected error occurred";
      setError(message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleIngest = async (target: IngestTarget) => {
    setIngestLoading(target);
    setError(null);
    try {
      const response = await fetch(INGEST_ENDPOINTS[target], {
        method: "POST",
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(
          `Ingest request failed (${response.status}): ${
            responseText || response.statusText
          }`,
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected error occurred";
      setError(message);
    } finally {
      setIngestLoading(null);
    }
  };

  const formattedResults = useMemo(
    () =>
      results.map((result) => ({
        ...result,
        displayDate: result.published
          ? (() => {
              const date = new Date(result.published);
              return Number.isNaN(date.getTime())
                ? "—"
                : new Intl.DateTimeFormat("en", {
                    year: "numeric",
                    month: "short",
                    day: "2-digit",
                  }).format(date);
            })()
          : "—",
        displayDistance: result.distance.toFixed(4),
      })),
    [results],
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 opacity-40 blur-3xl">
        <div className="absolute -left-32 top-10 h-64 w-64 rounded-full bg-violet-600/40" />
        <div className="absolute right-0 top-32 h-72 w-72 rounded-full bg-cyan-500/40" />
      </div>
      <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-12 lg:px-10">
        <header className="flex flex-col gap-2">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
            Intelligence Hub
          </p>
          <h1 className="text-3xl font-semibold text-slate-50 sm:text-4xl">
            Scientific Intelligence Dashboard
          </h1>
          <p className="text-sm text-slate-400">
            Powered by Cloud Run, BigQuery, and Vertex AI embeddings.
          </p>
        </header>

        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-5 shadow-lg shadow-black/30 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">
                  Semantic Search
                </h2>
                <p className="text-sm text-slate-400">
                  Query the corpus with vector search.
                </p>
              </div>
              <span className="rounded-full bg-violet-600/20 px-3 py-1 text-xs font-semibold text-violet-100">
                Live
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <label className="text-sm text-slate-300" htmlFor="query">
                Query
              </label>
              <textarea
                id="query"
                className="min-h-[120px] w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-1 ring-transparent transition focus:border-violet-500 focus:ring-violet-500/40"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={defaultQuery}
              />
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-300" htmlFor="topK">
                  Top K
                </label>
                <input
                  id="topK"
                  type="number"
                  min={1}
                  max={100}
                  className="w-24 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-1 ring-transparent transition focus:border-violet-500 focus:ring-violet-500/40"
                  value={topK}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    if (Number.isNaN(value)) return;
                    setTopK(Math.min(100, Math.max(1, value)));
                  }}
                />
              </div>

              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:shadow-cyan-500/30 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-70"
                onClick={handleSearch}
                disabled={isSearching}
              >
                {isSearching ? "Running..." : "Run Search"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-5 shadow-lg shadow-black/30 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">
                  Ingestion Controls
                </h2>
                <p className="text-sm text-slate-400">
                  Trigger downstream ingestions.
                </p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200">
                ETL
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => handleIngest("arxiv")}
                disabled={ingestLoading === "arxiv"}
                className="flex items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-slate-950/60 px-4 py-3 text-sm font-semibold text-violet-100 transition hover:border-violet-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>Ingest arXiv</span>
                {ingestLoading === "arxiv" && (
                  <span className="text-xs text-violet-200">Running...</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleIngest("osti")}
                disabled={ingestLoading === "osti"}
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-slate-950/60 px-4 py-3 text-sm font-semibold text-amber-100 transition hover:border-amber-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>Ingest OSTI</span>
                {ingestLoading === "osti" && (
                  <span className="text-xs text-amber-200">Running...</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleIngest("nasa-exoplanet")}
                disabled={ingestLoading === "nasa-exoplanet"}
                className="md:col-span-2 flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-slate-950/60 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:border-cyan-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>Ingest NASA Exoplanets</span>
                {ingestLoading === "nasa-exoplanet" && (
                  <span className="text-xs text-cyan-200">Running...</span>
                )}
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
                {error}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-5 shadow-lg shadow-black/30 backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-50">
              Search Results
            </h2>
            <div className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-200">
              {results.length} result{results.length === 1 ? "" : "s"}
            </div>
          </div>

          {!hasSearched && (
            <p className="mt-3 text-sm text-slate-400">
              Run a search to see semantically similar papers here.
            </p>
          )}

          {hasSearched && results.length === 0 && (
            <p className="mt-3 text-sm text-slate-400">No results found.</p>
          )}

          {results.length > 0 && (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-800/80">
              <div className="max-h-[480px] overflow-y-auto">
                <table className="min-w-full text-sm">
                  <thead className="sticky top-0 bg-slate-900/90 backdrop-blur">
                    <tr className="text-left text-slate-300">
                      <th className="px-4 py-3 font-medium">Paper</th>
                      <th className="px-4 py-3 font-medium">Published</th>
                      <th className="px-4 py-3 font-medium">Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {formattedResults.map((result) => (
                      <tr
                        key={result.paper_id}
                        className="transition hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3 align-top">
                          <div className="text-sm font-semibold text-slate-50">
                            {result.title ?? "Untitled paper"}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                            {result.summary ?? "No summary available."}
                          </p>
                          <div className="mt-2 text-[11px] text-slate-500">
                            ID: {result.paper_id}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top text-slate-200">
                          {result.displayDate}
                        </td>
                        <td className="px-4 py-3 align-top text-cyan-200">
                          {result.displayDistance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
