import type { PortfolioProject } from "@/types/project";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { LinkButton } from "@/components/ui/button";
import { Reveal } from "@/components/animations/reveal";
import { ProjectCard } from "@/components/portfolio/project-card";

export function FeaturedWork({ projects }: { projects: PortfolioProject[] }) {
  return (
    <Section id="selected-work" aria-labelledby="selected-work-title">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              id="selected-work-title"
              eyebrow="Portfolio"
              title="Selected Work"
              description="A collection of ideas transformed into meaningful digital experiences."
            />
            <LinkButton
              href="/work"
              variant="outline"
              className="w-full sm:w-auto"
            >
              View All Projects
            </LinkButton>
          </div>
        </Reveal>

        {projects.length > 0 ? (
          <div className="mt-10 grid gap-x-8 gap-y-10 md:mt-14 md:grid-cols-2 md:gap-y-14">
            {projects.slice(0, 6).map((project, i) => (
              <Reveal
                key={project.id}
                delay={(i % 2) * 0.1}
                className={i % 2 === 1 ? "md:mt-16" : undefined}
              >
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <p className="border-line text-ink-soft mt-14 rounded-2xl border border-dashed p-10 text-center">
              Featured projects will appear here once they are published.
            </p>
          </Reveal>
        )}
      </Container>
    </Section>
  );
}
