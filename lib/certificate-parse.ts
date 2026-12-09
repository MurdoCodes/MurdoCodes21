// Best-effort details from a certificate's text (Coursera's layout).
// Everything stays editable; nothing is filled in that the text does not say.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export type ParsedCertificate = {
  title?: string;
  issuedOn?: string;
  credentialUrl?: string;
  isProgram?: boolean;
  /** Group name a program certificate heads, e.g. "Google AI Essentials Specialization". */
  programGroup?: string;
  issuer?: string;
};

export function parseCertificateText(raw: string): ParsedCertificate {
  const lines = raw
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = lines.join("\n");
  const squashed = text.replace(/\s+/g, "");
  const result: ParsedCertificate = {};

  // "Aug 19, 2026" (sometimes letter-spaced: "A u g 1 7, 2 0 2 6")
  const date = squashed.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(\d{1,2}),(\d{4})/);
  if (date) {
    const month = MONTHS.indexOf(date[1].toLowerCase()) + 1;
    result.issuedOn = `${date[3]}-${String(month).padStart(2, "0")}-${date[2].padStart(2, "0")}`;
  }

  // Verify links can wrap across lines, so read them from the squashed text.
  const verify = squashed.match(/https?:\/\/(?:www\.)?coursera\.org\/verify\/(?:[a-z-]+\/)?[A-Z0-9]{12}/);
  if (verify) result.credentialUrl = verify[0].replace(/^http:/, "https:");

  const completedIndex = lines.findIndex((line) => /has successfully completed/i.test(line));
  if (completedIndex > -1) {
    if (/Specialization|Professional Certificate/i.test(lines[completedIndex])) {
      result.isProgram = true;
      // On program certificates the title sits among the course list, so take
      // it from the "Those who earn the … Certificate" blurb instead.
      const earn = text.match(/Those who earn the (.+?) (Professional )?Certificate/i);
      if (earn) result.title = earn[2] ? `${earn[1].trim()} Professional Certificate` : earn[1].trim();
      if (result.title) {
        const isSpecialization = /Specialization/i.test(lines[completedIndex]);
        result.programGroup =
          isSpecialization && !/specialization/i.test(result.title) ? `${result.title} Specialization` : result.title;
      }
    }
  }
  if (!result.title) {
    // Course certificates: the title is the line just above "an online course …".
    // Text order differs between PDF readers, so anchor on that line.
    const courseLine = lines.findIndex((line) => /^an online (course|project)/i.test(line));
    const title = courseLine > 0 ? lines[courseLine - 1] : "";
    if (title && !/has successfully completed/i.test(title)) result.title = title;
  }

  const authorized = text.match(/authorized by ([A-Z][\w&.\- ]+?) and offered through ([A-Z][\w]+)/);
  if (authorized) result.issuer = `${authorized[1]} · ${authorized[2]}`;
  else if (/coursera/i.test(text) && /google/i.test(text)) result.issuer = "Google · Coursera";

  return result;
}

const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** True when a program certificate's text lists this course title. */
export function programListsCourse(programText: string, courseTitle: string): boolean {
  const title = squash(courseTitle);
  return title.length > 3 && squash(programText).includes(title);
}
