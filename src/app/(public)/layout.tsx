import { ScrollProgress } from "@/components/animations/scroll-progress";
import { MobileActionBar } from "@/components/layout/mobile-action-bar";
import { Navbar } from "@/components/navigation/navbar";
import { Footer } from "@/components/layout/footer";
import { DemoBanner } from "@/components/portfolio/demo-banner";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ScrollProgress />
      <Navbar />
      <div className="flex-1">{children}</div>
      <Footer />
      <MobileActionBar />
      <DemoBanner />
    </>
  );
}
