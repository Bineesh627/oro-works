import {
  Clapperboard,
  Globe,
  MapPin,
  Megaphone,
  Palette,
  QrCode,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { SpotlightCard } from "@/components/animations/spotlight-card";
import { Reveal } from "@/components/animations/reveal";

const items: { title: string; text: string; icon: LucideIcon }[] = [
  {
    title: "Website Development",
    text: "Modern websites that present your business clearly online.",
    icon: Globe,
  },
  {
    title: "Branding & Design",
    text: "Creative designs that give your brand a consistent identity.",
    icon: Palette,
  },
  {
    title: "Social Media Management",
    text: "Keep your social profiles active and on brand.",
    icon: Share2,
  },
  {
    title: "Digital Marketing",
    text: "Reach more customers with focused online marketing.",
    icon: Megaphone,
  },
  {
    title: "AI Video Creation",
    text: "Short videos created with AI tools to tell your story.",
    icon: Clapperboard,
  },
  {
    title: "Product Catalogue & QR Menu",
    text: "Digital catalogues and menus customers can open with a scan.",
    icon: QrCode,
  },
  {
    title: "Google Business Setup",
    text: "Get your business listed so local customers can find you.",
    icon: MapPin,
  },
];

export function ServicesSection() {
  return (
    <Section id="services" aria-labelledby="services-title">
      <Container>
        <Reveal>
          <SectionHeading
            id="services-title"
            eyebrow="Services"
            title="What We Create"
          />
        </Reveal>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 md:gap-4 lg:grid-cols-3">
          {items.map(({ title, text, icon: Icon }, i) => (
            <li key={title}>
              <Reveal delay={(i % 3) * 0.08} className="h-full">
                <SpotlightCard className="group h-full">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan font-mono text-xs tracking-[0.25em]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Icon
                      aria-hidden
                      className="text-digital-blue group-hover:text-cyan size-6 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6"
                    />
                  </div>
                  <h3 className="font-display mt-6 text-lg font-bold sm:mt-8 sm:text-xl">
                    {title}
                  </h3>
                  <p className="text-ink-soft mt-2">{text}</p>
                </SpotlightCard>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
