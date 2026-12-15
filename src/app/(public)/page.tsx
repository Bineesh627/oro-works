import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationJsonLd } from "@/lib/structured-data";
import { ServicesTicker } from "@/components/layout/services-ticker";
import { Hero } from "@/components/hero/hero";
import { FeaturedWork } from "@/components/portfolio/featured-work";
import { ServicesSection } from "@/components/services/services-section";
import { AboutSection } from "@/components/layout/about-section";
import { ProcessSection } from "@/components/process/process-section";
import { ContactCta } from "@/components/contact/contact-cta";
import { getFeaturedProjects } from "@/features/projects/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const featured = await getFeaturedProjects(6);

  return (
    <main>
      <JsonLd data={organizationJsonLd()} />
      <Hero />
      <ServicesTicker />
      <FeaturedWork projects={featured} />
      <ServicesSection />
      <AboutSection />
      <ProcessSection />
      <ContactCta />
    </main>
  );
}
