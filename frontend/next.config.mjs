const { env } = process;

/** @type {import('next').NextConfig} */
export default {
  // do not generate an AGENTS.md file
  agentRules: false,
  experimental: { agentUpgrade: false },

  // The app lives in a subfolder of the repo; without this Next.js may pick the wrong root
  turbopack: { root: import.meta.dirname },

  // The old VITE_ names still work, so existing .env files and hosting settings need no change
  env: {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? env.VITE_CLERK_PUBLISHABLE_KEY ?? "",
    NEXT_PUBLIC_API_URL: env.NEXT_PUBLIC_API_URL ?? env.VITE_API_URL ?? "/api",
    NEXT_PUBLIC_STREAM_API_KEY: env.NEXT_PUBLIC_STREAM_API_KEY ?? env.VITE_STREAM_API_KEY ?? "",
  },
};
