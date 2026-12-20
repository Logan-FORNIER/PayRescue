import type { MetadataRoute } from "next";

const BASE_URL = "https://payrescue.logan-fornier.workers.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "*",
          "OAI-SearchBot",
          "ChatGPT-User",
          "GPTBot",
          "PerplexityBot",
          "ClaudeBot",
          "Googlebot",
        ],
        allow: "/",
        disallow: ["/dashboard", "/api/", "/login", "/signup"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
