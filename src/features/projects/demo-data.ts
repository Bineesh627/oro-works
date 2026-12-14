// DEVELOPMENT DEMO DATA ONLY.
// These records are placeholders for building and testing the UI. They are
// not real ORO WORKS projects and are served only when ENABLE_DEMO_DATA=true
// outside Vercel production (see isDemoDataEnabled).

import type { Category, ProjectDetail } from "@/types/project";

export const demoCategories: Category[] = [
  {
    id: "c1",
    name: "Branding & Logo Design",
    slug: "branding-logo-design",
    description: null,
  },
  {
    id: "c2",
    name: "Website Development",
    slug: "website-development",
    description: null,
  },
  {
    id: "c3",
    name: "Social Media Designs",
    slug: "social-media-designs",
    description: null,
  },
  {
    id: "c4",
    name: "Digital Marketing",
    slug: "digital-marketing",
    description: null,
  },
  { id: "c5", name: "Content", slug: "content", description: null },
];

const gallery = (n: number) =>
  [1, 2, 3, 4].slice(0, n).map((i) => ({
    id: `g${i}`,
    url: `/images/demo/gallery-${i}.svg`,
    alt: `Demo gallery image ${i}`,
  }));

const base = {
  overview: "Demo overview text used only to preview the case study layout.",
  challenge:
    "Demo challenge text.\n\nA second paragraph shows paragraph spacing.",
  solution: "Demo solution text used to preview the layout.",
  deliverables: [
    "Demo deliverable one",
    "Demo deliverable two",
    "Demo deliverable three",
  ],
  technologies: ["Demo tool A", "Demo tool B"],
  metaTitle: null,
  metaDescription: null,
};

function project(
  n: number,
  category: Category,
  overrides: Partial<ProjectDetail> = {},
): ProjectDetail {
  return {
    ...base,
    id: `demo-${n}`,
    slug: `demo-project-${n}`,
    title: `Demo Project ${String(n).padStart(2, "0")}`,
    shortDescription:
      "Placeholder project for development. Not a real client project.",
    categoryName: category.name,
    categorySlug: category.slug,
    coverImageUrl: `/images/demo/cover-${n}.svg`,
    coverImageAlt: `Demo cover image ${n}`,
    gallery: gallery(4),
    isFeatured: n <= 4,
    ...overrides,
  };
}

const [branding, website, social, marketing, content] = demoCategories;

export const demoProjects: ProjectDetail[] = [
  project(1, branding),
  project(2, website),
  project(3, social, { gallery: gallery(2) }),
  project(4, marketing),
  project(5, content, { isFeatured: false }),
  // Intentionally sparse: verifies incomplete case studies still render.
  project(6, website, {
    isFeatured: false,
    overview: null,
    challenge: null,
    solution: null,
    deliverables: [],
    technologies: [],
    gallery: [],
  }),
];
