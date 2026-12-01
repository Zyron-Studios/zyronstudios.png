import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getInstitutions, getProvinces, searchResidences } from "@/lib/repo";
import { legalDocs } from "@/content/legal";

export const dynamic = "force-dynamic";

/** Only pages with real content: provinces, cities that have listings, institutions, real (non-demo) residences and static pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const all = searchResidences();
  const cities = [...new Set(all.map((x) => x.r.citySlug).filter(Boolean))] as string[];
  const real = all.filter((x) => !x.r.isDemo);
  const u = (p: string) => ({ url: `${site.url}${p}` });
  return [
    ...["", "/accommodation", "/map", "/provinces", "/universities", "/how-it-works", "/about", "/contact", "/faq", "/tools/budget", "/list-your-residence", "/safety", "/report"].map(u),
    ...getProvinces().map((p) => u(`/provinces/${p.slug}`)),
    ...cities.map((c) => u(`/cities/${c}`)),
    ...getInstitutions().map((i) => u(`/universities/${i.slug}`)),
    ...real.map((x) => ({ url: `${site.url}/residences/${x.r.slug}`, lastModified: x.r.updatedAt })),
    ...legalDocs.filter((d) => d.slug !== "safety").map((d) => u(`/legal/${d.slug}`)),
  ];
}
