// Single source of truth for verified ORO WORKS company information.
// Do not add claims that are not in the business brochure.

export const site = {
  name: "ORO WORKS",
  tagline: "Think Original. Create Impact.",
  philosophy: ["Originality", "Reach", "Outcomes"],
  location: "Cochin, Kerala, India",
  email: "oroworks@mail.com",
  phone: "6282407169",
  phoneDisplay: "62824 07169",
  // Assumes an Indian number (+91). Confirm with the client.
  whatsappUrl: "https://wa.me/916282407169",
  website: "www.oroworks.com",
  // Social profile URLs were not provided. Footer renders only entries added here.
  socials: [] as { label: string; href: string }[],
} as const;

export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/contact" },
] as const;

export const services = [
  "Website Development",
  "Branding & Design",
  "Social Media Management",
  "Digital Marketing",
  "AI Video Creation",
  "Product Catalogue & QR Menu",
  "Google Business Setup",
] as const;
