import { Container, Section } from "@/components/ui/section";
import { LinkButton } from "@/components/ui/button";
import { Reveal } from "@/components/animations/reveal";
import { site } from "@/lib/site";

export function ContactCta() {
  return (
    <Section className="pt-0 md:pt-0 lg:pt-0">
      <Container>
        <Reveal from="scale">
          <div className="cta-gradient text-midnight relative overflow-hidden rounded-3xl px-5 py-14 text-center md:px-16 md:py-24">
            <h2 className="font-display mx-auto max-w-3xl text-[length:var(--text-section)] leading-[1.02] font-bold tracking-tight">
              Have an Idea? Let&apos;s Make It Happen.
            </h2>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:mt-10 sm:flex-row">
              <LinkButton
                href="/contact"
                size="lg"
                className="!bg-midnight !text-ink !bg-none hover:!shadow-[0_0_32px_rgba(7,21,38,0.5)]"
              >
                Start a Project
              </LinkButton>
              <LinkButton
                href={site.whatsappUrl}
                external
                variant="outline"
                size="lg"
                className="border-midnight/60 text-midnight hover:border-midnight hover:text-midnight"
              >
                WhatsApp Us
              </LinkButton>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
