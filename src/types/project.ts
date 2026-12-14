// Shapes used by public portfolio components. Supabase-backed data
// (Phase 5) is mapped into these types.

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type PortfolioProject = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  coverImageUrl: string | null;
  coverImageAlt?: string;
};

export type ProjectMedia = {
  id: string;
  url: string;
  alt: string;
};

// Every narrative field is optional so incomplete case studies can be published.
export type ProjectDetail = PortfolioProject & {
  overview: string | null;
  challenge: string | null;
  solution: string | null;
  deliverables: string[];
  technologies: string[];
  gallery: ProjectMedia[];
  isFeatured: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
};
