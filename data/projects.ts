export type Project = {
  id?: string;
  slug: string;
  name: string;
  image: string;
  /** CSS object-position for crops, e.g. "50% 0%" (top). Defaults to centre. */
  imagePosition?: string;
  summary: string;
  problem: string;
  role: string;
  outcome: string;
  stack: string[];
  highlights: string[];
  features: string[];
  liveUrl?: string;
  codeUrl?: string;
  sortOrder: number;
};

// Built-in case studies. The public site uses these when Supabase is unset,
// paused, or the projects table is empty. The admin dashboard can copy them
// into Supabase with "Load built-in case studies".
const projects: Project[] = [
  {
    slug: "ascarma-company-portfolio",
    name: "Ascarma Company Portfolio",
    image: "/projects/ascarma.png",
    summary:
      "A corporate portfolio website for Ascarma Company, built on a modern, full-stack architecture utilizing Payload CMS, Next.js, and PostgreSQL.",
    problem:
      "Ascarma needed a corporate site their own team could keep current. Routine content changes were waiting on a developer, so updates took days. The public site still had to stay fast and readable to search engines after editing moved in-house.",
    role:
      "I designed and built the full stack: Payload CMS content models, the Next.js frontend, and the PostgreSQL data layer. I also trained the client's editors so the team could publish without a developer in the loop.",
    outcome:
      "The company shipped a fast, SEO-friendly site with a self-serve admin panel. Content-update turnaround went from days to minutes.",
    stack: ["Payload CMS", "Next.js", "PostgreSQL"],
    highlights: [
      "Self-serve Payload admin for a non-technical team",
      "Next.js frontend on a PostgreSQL data layer",
      "SEO-friendly public site",
      "Editor training included with the handoff",
      "Content updates moved from days to minutes",
    ],
    features: [
      "Corporate portfolio pages the client can edit",
      "Payload CMS content models",
      "PostgreSQL-backed content",
      "Public site built with Next.js",
    ],
    liveUrl: "https://ascarma.com.au/",
    sortOrder: 0,
  },
  {
    slug: "xray-ai-automation",
    name: "XRAY AI Automation",
    image: "/projects/xray-ai.png",
    summary:
      "A website diagnostic for Australian small businesses. It scans a site with a 36-step, multi-model AI pipeline and returns a plain-English report on website health, AI search visibility and estimated revenue impact.",
    problem:
      "Small business owners rarely know why their website isn't bringing in customers, and now they also need to know whether AI assistants like ChatGPT and Perplexity recommend them. On top of the usual technical health and performance checks, there was no easy way to see that visibility.\n\nXRAY AI needed to turn a single URL into a report a non-technical owner can act on, with an estimate of what the problems cost in revenue.",
    role:
      "I was one of four developers at Ascarma on XRAY AI. I built much of the product around the AI pipeline: the Next.js marketing pages and customer dashboard, sign-up and accounts, the partners directory with discount codes, the superadmin tools (scans with rescan and resend, an audit log, user impersonation and a per-scan costs view), and Brevo email nurturing and subscriptions.\n\nOn the pipeline side, I diagnosed Claude quality-gate failures when the scanner was pointed at major brands, traced them to bot-protected crawls and verified the Playwright crawler fallback, and fixed first-scan trend handling so weekly monitoring emails stopped reporting missing comparison data.",
    outcome:
      "XRAY AI is live, with a free scan, a one-off full report and fortnightly monitoring billed through Stripe. Each report combines 12 deterministic audits with the AI pipeline, a multi-model revenue estimate and an AI-visibility score. A Claude quality gate and a multi-LLM fallback mean a report still renders when a site blocks crawling or a model returns something inconsistent.",
    stack: [
      "Next.js",
      "Node.js",
      "PostgreSQL",
      "Express",
      "Claude API",
      "OpenAI API",
      "Perplexity API",
      "Gemini API",
      "Grok (xAI)",
      "Playwright",
      "Stripe",
      "Brevo",
      "PDFKit",
    ],
    highlights: [
      "Multi-model AI pipeline: Perplexity, OpenAI, Claude, Gemini and Grok in one product",
      "Built the customer dashboard, accounts and superadmin tools around the pipeline",
      "Revenue estimates by consensus: four models in parallel, median with outlier rejection, Claude synthesis",
      "AI-visibility checks ask ChatGPT and Perplexity customer-style questions and look for the business",
      "Claude quality gate with targeted patching, plus a multi-LLM fallback so a report always renders",
      "Per-scan cost tracking across every AI provider, shown in the admin costs view",
    ],
    features: [
      "Website health score from 12 deterministic audits, PageSpeed, security and mobile checks",
      "AI search visibility score against ChatGPT and Perplexity",
      "Estimated revenue impact of the issues found",
      "Competitor comparison",
      "Plain-English PDF report and fortnightly monitoring emails",
      "One-off reports and subscriptions through Stripe",
      "Partners directory and superadmin dashboard",
    ],
    liveUrl: "https://xrayai.online/",
    sortOrder: 1,
  },
  {
    slug: "credit-sidekick",
    name: "Credit SideKick",
    image: "/projects/credit-sidekick.png",
    imagePosition: "50% 0%",
    summary:
      "A self-service credit management platform enabling users to monitor their credit, access financial education, and repair their credit reports, currently onboarding founding members ahead of its iOS and Android app launch.",
    problem:
      "Consumers needed an affordable, self-service way to monitor and repair their credit without hiring an expensive credit-repair agency.",
    role:
      "I built the web platform and the mobile app foundations: real-time features with Socket.IO, Redis caching, a Prisma data layer, Stripe subscriptions, and Google Gemini. The same backend supports the Expo app still in progress.",
    outcome:
      "The product is onboarding founding members ahead of launch. iOS and Android apps are in progress on the same backend.",
    stack: [
      "Node.js",
      "Expo",
      "Stripe",
      "NativeWind",
      "Redux",
      "Zustand",
      "Express",
      "AWS",
      "Postmark",
      "Socket.IO",
      "Redis",
      "Prisma",
      "Google Gemini",
    ],
    highlights: [
      "Self-service credit monitoring, education, and report repair",
      "Real-time features with Socket.IO and Redis",
      "Stripe subscriptions on a Prisma data layer",
      "Web platform plus Expo mobile foundations",
      "Founding members onboarding before the iOS and Android launch",
    ],
    features: [
      "Credit monitoring",
      "Financial education",
      "Credit report repair",
      "Stripe subscriptions",
      "Real-time updates",
      "Shared backend for the web app and the in-progress mobile apps",
    ],
    liveUrl: "https://creditsidekick.ai/",
    sortOrder: 2,
  },
  {
    slug: "live-traders",
    name: "Live Traders",
    image: "/projects/livetraders.png",
    summary:
      "A real-time live trading platform built on WordPress, utilizing a custom plugin for core business logic, Red5Pro WebRTC for low-latency live video streaming, and Socket.IO for instant data communication.",
    problem:
      "The client needed low-latency live video streaming combined with real-time trading data, layered on top of an existing WordPress site.",
    role:
      "I built a custom WordPress plugin for the core business logic, integrated Red5Pro WebRTC for the live video, and added Socket.IO plus Express.js for instant data sync.",
    outcome:
      "The site runs a stable low-latency streaming experience for live trading sessions, and it is in production.",
    stack: ["WordPress", "Express.js", "Socket.IO", "Red5Pro WebRTC"],
    highlights: [
      "Custom WordPress plugin for the core business logic",
      "Red5Pro WebRTC for low-latency live video",
      "Socket.IO for instant data sync",
      "Express.js alongside the existing WordPress site",
      "In production for live trading sessions",
    ],
    features: [
      "Live trading sessions",
      "Low-latency video streaming",
      "Real-time trading data",
      "WordPress site extended with a custom plugin",
    ],
    liveUrl: "https://livetraders.com/",
    sortOrder: 3,
  },
];

export function getStaticProjects(): Project[] {
  return projects;
}

export function getStaticProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
