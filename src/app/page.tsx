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

  const formattedResults = u