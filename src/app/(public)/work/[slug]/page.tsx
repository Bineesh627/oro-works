import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { ProjectDetail } from "@/types/project";
import { Container, SectionHeading } from "@/components/ui/section";
import { MediaImage } from "@/components/ui/media-image";
import { Gallery } from "@/components/projects/gallery";
import { Paragraphs, TextBlock } from "@/components/projects/text-block";
import { ProjectNav } from "@/components/projects/project-nav";
import { ProjectCard } from "@/components/portfolio/project-card";
import { ContactCta } from "@/components/contact/contact-cta";
import {
  getAdjacentProjects,
  getProjectBySlug,
  getPublishedProjects,
  getRelatedProjects,
} from "@/features/projects/queries";

type Props = { params: Promise<{ slug: string }> };

const PLACEHOLDER_SLUG = "__no-published-projects__";

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  // Cache Components requires at least one param at build time. When nothing
  // is published yet, the placeholder renders the not-found page.
  if (projects.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };
  return {
    title: project.metaTitle ?? project.title,
    description:
      project.metaDescription ?? project.shortDescription ?? undefined,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      type: "article",
      title: project.metaTitle ?? project.title,
      description:
        project.metaDescription ?? project.shortDescription ?? undefined,
      url: `/work/${project.slug}`,
      // Real uploaded cover only; otherwise the site-wide brand image is used.
      ...(project.coverImageUrl?.startsWith("https://")
        ? { images: [{ url: project.coverImageUrl, alt: project.title }] }
        : {}),
    },
  };
}

async function ProjectContent({ project }: { project: ProjectDetail }) {
  const [related, { previous, next }] = await Promise.all([
    getRelatedProjects(project),
    getAdjacentProjects(project),
  ]);

  return (
    <article>
      <Container className="pt-28 md:pt-40">
        <Link
          href="/work"
          className="text-ink-soft hover:text-cyan mb-8 inline-flex min-h-11 items-center gap-2 text-sm"
        >
          <ArrowLeft className="size-4" /> All projects
        </Link>
        <header className="max-w-4xl">
          {project.categoryName && (
            <p className="text-cyan mb-4 font-mono text-xs tracking-[0.3em] uppercase">
              {project.categoryName}
            </p>
          )}
          <h1 className="font-display text-[length:var(--text-section)] leading-[1.02] font-bold tracking-tight">
            {project.title}
          </h1>
          {project.shortDescription && (
            <p className="text-ink-soft mt-5 text-lg md:text-xl">
              {project.shortDescription}
            </p>
          )}
        </header>

        {project.coverImageUrl && (
          <div className="border-line bg-card relative mt-12 aspect-[16/9] overflow-hidden rounded-3xl border">
            <MediaImage
              src={project.coverImageUrl}
              alt={project.coverImageAlt ?? project.title}
              fill
              priority
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover"
            />
          </div>
        )}

        <div className="mt-12">
          {project.overview && (
            <TextBlock label="Overview">
              <Paragraphs text={project.overview} />
            </TextBlock>
          )}
          {project.challenge && (
            <TextBlock label="Challenge">
              <Paragraphs text={project.challenge} />
            </TextBlock>
          )}
          {project.solution && (
            <TextBlock label="Creative Solution">
              <Paragraphs text={project.solution} />
            </TextBlock>
          )}
          {project.deliverables.length > 0 && (
            <TextBlock label="Deliverables">
              <ul className="space-y-2">
                {project.deliverables.map((d) => (
                  <li key={d} className="flex gap-3">
                    <span
                      aria-hidden
                      className="bg-cyan mt-3 size-1.5 shrink-0 rounded-full"
                    />
                    {d}
                  </li>
                ))}
              </ul>
            </TextBlock>
          )}
          {project.technologies.length > 0 && (
            <TextBlock label="Tools & Technologies">
              <ul className="flex flex-wrap gap-2">
                {project.technologies.map((t) => (
                  <li
                    key={t}
                    className="border-line text-ink rounded-full border px-4 py-1.5 text-sm"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </TextBlock>
          )}
        </div>

        {project.gallery.length > 0 && (
          <section aria-label="Project gallery" className="mt-6">
            <Gallery images={project.gallery} />
          </section>
        )}

        <div className="mt-16">
          <ProjectNav previous={previous} next={next} />
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="py-16 md:py-24">
            <SectionHeading id="related-title" title="Related Projects" />
            <ul className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.id}>
                  <ProjectCard project={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
      <ContactCta />
    </article>
  );
}

export default async function ProjectPage({ params }: Props) {
  // Unknown slugs show the not-found page. With Cache Components the response
  // for a slug that was not prerendered starts as 200, and Next.js adds a
  // noindex robots tag so it is not indexed. Phase 5 reads must be cached
  // ("use cache") so this page stays prerenderable.
  const { slug } = await params;
  if (slug === PLACEHOLDER_SLUG) notFound();
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <main>
      <ProjectContent project={project} />
    </main>
  );
}
