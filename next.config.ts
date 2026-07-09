import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root so Turbopack/Next don't infer it from a stray
  // lockfile in a parent directory (silences the multi-lockfile warning).
  turbopack: {
    root: import.meta.dirname,
  },
  // Scope Node file-tracing to this project (not the parent dir). Turbopack still
  // emits a benign "unexpected file in NFT list" warning because the API routes
  // read the filesystem (file-based persistence); it does not affect the build,
  // and NFT output only matters for serverless deploys, which aren't the target.
  outputFileTracingRoot: import.meta.dirname,
};

export default nextConfig;
