import "server-only";
import { getCities, getInstitutions, getProvinces } from "@/lib/repo";

export function filterOptions() {
  return {
    provinces: getProvinces(),
    cities: getCities().map((c) => ({ slug: c.slug, name: c.name, group: c.province })),
    institutions: getInstitutions().map((i) => ({ slug: i.slug, name: i.name })),
    campuses: getInstitutions().flatMap((i) => i.campuses.map((c) => ({ institution: i.slug, name: c.name }))),
  };
}
