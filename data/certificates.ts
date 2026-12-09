import type { Certificate } from "@/lib/certificate-shared";

type BuiltIn = Omit<Certificate, "id" | "imageUrl" | "sortOrder">;

const PRO = "Google AI Professional Certificate";
const ESSENTIALS = "Google AI Essentials Specialization";
const ISSUER = "Google · Coursera";

// Built-in certificates. The site shows these when Supabase is unset or the
// certificates table is empty; the dashboard can copy them into Supabase.
// Images live in public/certificates.
const builtIn: BuiltIn[] = [
  {
    title: "Google AI Professional Certificate",
    issuer: ISSUER,
    issuedOn: "2026-12-03",
    credentialUrl: "https://coursera.org/verify/professional-cert/D8TZPDMT8JND",
    group: PRO,
    isProgram: true,
    imagePath: "/certificates/google-ai-professional-certificate.webp",
  },
  course(PRO, "AI Fundamentals", "2026-08-19", "D43VXTPLFSPH", "ai-fundamentals"),
  course(PRO, "AI for Brainstorming and Planning", "2026-08-19", "V3MCOORI61EZ", "ai-for-brainstorming-and-planning"),
  course(PRO, "AI for Research and Insights", "2026-08-19", "4LLL0PWKQFL8", "ai-for-research-and-insights"),
  course(PRO, "AI for Writing and Communicating", "2026-11-04", "BD9SBU8ERW1Q", "ai-for-writing-and-communicating"),
  course(PRO, "AI for Content Creation", "2026-11-04", "HFVEQJW50M9R", "ai-for-content-creation"),
  course(PRO, "AI for Data Analysis", "2026-11-04", "CUS2VX5UFW7O", "ai-for-data-analysis"),
  course(PRO, "AI for App Building", "2026-12-03", "U7IV72ZNMOJ0", "ai-for-app-building"),
  course(PRO, "AI for App Deployment", "2026-11-04", "WRB8HT98SZX8", "ai-for-app-deployment"),
  {
    title: "Google AI Essentials",
    issuer: ISSUER,
    issuedOn: "2026-08-18",
    credentialUrl: "https://coursera.org/verify/specialization/9CETG032TWT7",
    group: ESSENTIALS,
    isProgram: true,
    imagePath: "/certificates/google-ai-essentials.webp",
  },
  course(ESSENTIALS, "Introduction to AI", "2026-08-17", "GWHQE27NXZKZ", "introduction-to-ai"),
  course(ESSENTIALS, "Maximize Productivity With AI Tools", "2026-08-18", "7NZHTVPNGZI0", "maximize-productivity-with-ai-tools"),
  course(ESSENTIALS, "Discover the Art of Prompting", "2026-08-18", "V9YP3JLE08VV", "discover-the-art-of-prompting"),
  course(ESSENTIALS, "Use AI Responsibly", "2026-08-18", "70AMQMZVAXM4", "use-ai-responsibly"),
  course(ESSENTIALS, "Stay Ahead of the AI Curve", "2026-08-18", "M5FPFCT4PXK8", "stay-ahead-of-the-ai-curve"),
];

function course(group: string, title: string, issuedOn: string, verifyId: string, file: string): BuiltIn {
  return {
    title,
    issuer: ISSUER,
    issuedOn,
    credentialUrl: `https://coursera.org/verify/${verifyId}`,
    group,
    isProgram: false,
    imagePath: `/certificates/${file}.webp`,
  };
}

export function getBuiltInCertificates(): Certificate[] {
  return builtIn.map((cert, index) => ({
    ...cert,
    id: `builtin-${index}`,
    imageUrl: cert.imagePath,
    sortOrder: index,
  }));
}
