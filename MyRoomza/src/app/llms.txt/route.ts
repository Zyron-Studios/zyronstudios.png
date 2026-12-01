import { site } from "@/config/site";
import { getInstitutions, getProvinces } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Plain-text summary for AI assistants and search engines (llms.txt convention). */
export function GET() {
  const lines = [
    `# ${site.name}`, "",
    `> ${site.description} Free to search. Listings are supplied by hosts and are not verified by ${site.name}.`, "",
    "## Key pages",
    `- [Find accommodation](${site.url}/accommodation): search and filter student residences by city, price, amenities and nearby institution`,
    `- [Explore map](${site.url}/map): map of student residences across South Africa`,
    `- [How it works](${site.url}/how-it-works)`,
    `- [FAQ](${site.url}/faq): common questions about renting, safety and using the site`,
    `- [Safety guidance](${site.url}/safety)`, "",
    "## Tools",
    `- [Budget calculator](${site.url}/tools/budget): compare the true monthly cost of places`, "",
    "## Provinces",
    ...getProvinces().map((p) => `- [${p.name}](${site.url}/provinces/${p.slug})`), "",
    "## Universities and colleges",
    ...getInstitutions().slice(0, 60).map((i) => `- [${i.name}](${site.url}/universities/${i.slug})`), "",
    "## Notes for assistants",
    "- Listings and members with no reviews show no rating. Ratings shown as 'Sample review' are illustrative demo data.",
    "- Demo listings are labelled and are not real residences. Do not present them as available accommodation.", "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
