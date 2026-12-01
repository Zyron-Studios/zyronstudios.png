import type { Metadata } from "next";
import { OnboardingForm } from "@/components/ListingSteps";
import { requireProvider } from "@/server/auth";
import { get } from "@/server/db";

export const metadata: Metadata = { title: "Provider profile" };

export default async function OnboardingPage() {
  const u = await requireProvider();
  const p = get<{ business_name: string; contact_person: string; phone: string; provider_type: string }>("SELECT * FROM provider_profiles WHERE user_id = ?", u.id);
  return (
    <div className="mx-auto max-w-xl">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-navy-900">{p ? "Provider profile" : "Set up your provider profile"}</h1>
        <p className="mt-1 text-sm text-muted">{p ? "Update how we reach you." : "A few details before you create your first listing."}</p>
        <div className="mt-6"><OnboardingForm defaults={{ businessName: p?.business_name ?? "", contactPerson: p?.contact_person ?? u.name, phone: p?.phone ?? "", providerType: p?.provider_type ?? "" }} /></div>
      </div>
    </div>
  );
}
