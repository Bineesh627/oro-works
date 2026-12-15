import { Container, Section, SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/animations/reveal";

const pillars = [
  { title: "Creative Ideas", text: "Original thinking behind every design." },
  {
    title: "Online Growth",
    text: "Helping businesses build their brand online.",
  },
  {
    title: "Customer Reach",
    text: "Connecting your business with more customers.",
  },
];

export function AboutSection() {
  return (
    <Section
      id="about"
      aria-labelledby="about-title"
      className="from-midnight via-deep-blue/20 to-midnight bg-gradient-to-b"
    >
      <Container className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal from="left">
          <SectionHeading
            id="about-title"
            eyebrow="About"
            title="Creativity Meets Technology."
          />
        </Reveal>
        <div>
          <Reveal from="right">
            <p className="text-ink-soft text-lg md:text-xl">
              ORO WORKS helps businesses build their brand and grow online
              through creative ideas, modern digital experiences and meaningful
              solutions.
            </p>
          </Reveal>
          <ul className="mt-10 grid gap-6 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {pillars.map((p, i) => (
              <li key={p.title}>
                <Reveal delay={i * 0.1} from="scale">
                  <div className="border-cyan/40 border-t pt-4">
                    <h3 className="font-display text-lg font-bold">
                      {p.title}
                    </h3>
                    <p className="text-ink-soft mt-1 text-sm">{p.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
