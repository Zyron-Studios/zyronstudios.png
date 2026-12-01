import type { Metadata } from "next";
import { PageBand } from "@/components/PageHeader";
import { ProvinceCard } from "@/components/ProvinceCard";
import { getCities, getInstitutions, getProvinces } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Student accommodation by province",
  description: "Browse student accommodation in all nine South African provinces: cities, universities and colleges.",
  alternates: { canonical: "/provinces" },
};

export default function ProvincesPage() {
  const provinces = getProvinces(), cities = getCities(), institutions = getInstitutions();
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Provinces" }]} title="Browse by province" intro="Choose a province to see its cities, institutions and student accommodation." />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {provinces.map((p) => (
            <li key={p.slug}><ProvinceCard slug={p.slug} name={p.name} cities={cities.filter((c) => c.province === p.slug).length} institutions={institutions.filter((i) => i.province === p.slug).length} /></li>
          ))}
        </ul>
      </div>
    </>
  );
}
