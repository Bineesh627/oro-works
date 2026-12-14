import type { Metadata } from "next";
import { Container, SectionHeading } from "@/components/ui/section";
import { PortfolioBrowser } from "@/components/portfolio/portfolio-browser";
import {
  getCategories,
  getPublishedProjects,
} from "@/features/projects/queries";

export const metadata: Metadata = {
  title: "Our Work",
  description:
    "Explore a selection of creative projects, digital experiences and visual identities developed by ORO WORKS.",
  alternates: { canonical: "/work" },
};

export default async function WorkPage() {
  const [categories, projects] = await Promise.all([
    getCategories(),
    getPublishedProjects(),
  ]);

  return (
    <main className="pt-28 pb-24 md:pt-40 md:pb-32">
      <Container>
        <SectionHeading
          id="work-title"
          as="h1"
          eyebrow="Portfolio"
          title="Our Work."
          description="Explore a selection of creative projects, digital experiences and visual identities developed by ORO WORKS."
        />
        <div className="mt-12">
          <PortfolioBrowser categories={categories} projects={projects} />
        </div>
      </Container>
    </main>
  );
}
