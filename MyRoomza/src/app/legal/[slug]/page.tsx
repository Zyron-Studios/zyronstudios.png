import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/LegalDocument";
import { getLegalDoc, legalDocs } from "@/content/legal";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => legalDocs.filter((d) => d.slug !== "safety").map((d) => ({ slug: d.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getLegalDoc((await params).slug);
  return d ? { title: d.title, description: d.summary, alternates: { canonical: `/legal/${d.slug}` } } : {};
}

export default async function LegalPage({ params }: Props) {
  const d = getLegalDoc((await params).slug);
  if (!d || d.slug === "safety") notFound();
  return <LegalDocument doc={d} />;
}
