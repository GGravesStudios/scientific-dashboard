import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    // Keep Turbopack rooted to this project; remove if you prefer defaults.
    root: __dirname,
  },
  async rewrites() {
    // Proxy the backend so calls to /api/* go to the Cloud Run service.
    // If NEXT_PUBLIC_API_BASE_URL is a relative path (e.g. "/api"), use the default remote base.
    const publicBase = process.env.NEXT_PUBLIC_API_BASE_URL;
    const backendBase = publicBase?.startsWith("http")
      ? publicBase
      : "https://scientific-ingest-537415127848.us-west1.run.app";

    return [
      { source: "/api/search", destination: `${backendBase}/search` },
      { source: "/api/ingest/arxiv", destination: `${backendBase}/ingest/arxiv` },
      { source: "/api/ingest/osti", destination: `${backendBase}/ingest/osti` },
      {
        source: "/api/ingest/nasa-exoplanet",
        destination: `${backendBase}/ingest/nasa-exoplanet`,
      },
      { source: "/api/health", destination: `${backendBase}/health` },
      { source: "/api", destination: backendBase },
    ];
  },
};

export default nextConfig;
