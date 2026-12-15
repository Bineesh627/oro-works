import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui/section";
import { ContactForm } from "@/components/contact/contact-form";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Have an idea? Tell ORO WORKS about your project and we will get back to you.",
  alternates: { canonical: "/contact" },
};

const details = [
  {
    icon: Mail,
    label: "Email",
    value: site.email,
    href: `mailto:${site.email}`,
  },
  {
    icon: Phone,
    label: "Phone",
    value: site.phoneDisplay,
    href: `tel:+91${site.phone}`,
  },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    value: "Chat with us",
    href: site.whatsappUrl,
    external: true,
  },
  { icon: MapPin, label: "Location", value: site.location },
] as const;

export default function ContactPage() {
  return (
    <main id="main" className="pt-28 pb-24 md:pt-40 md:pb-32">
      <Container>
        <SectionHeading
          id="contact-title"
          as="h1"
          eyebrow="Contact"
          title="Have an Idea? Let's Make It Happen."
          description="Tell us about your business and what you need. We will reply by email or phone."
        />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <ContactForm />
          <aside aria-label="Contact details">
            <ul className="space-y-5">
              {details.map((d) => {
                const Icon = d.icon;
                const body = (
                  <>
                    <Icon
                      className="text-cyan mt-0.5 size-5 shrink-0"
                      aria-hidden
                    />
                    <span>
                      <span className="text-ink-soft block text-xs">
                        {d.label}
                      </span>
                      <span className="text-ink">{d.value}</span>
                    </span>
                  </>
                );
                return (
                  <li key={d.label}>
                    {"href" in d ? (
                      <a
                        href={d.href}
                        {...("external" in d
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="hover:text-cyan flex min-h-11 items-start gap-3"
                      >
                        {body}
                      </a>
                    ) : (
                      <div className="flex min-h-11 items-start gap-3">
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </Container>
    </main>
  );
}
