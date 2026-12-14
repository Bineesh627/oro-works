import type { Metadata } from "next";

// The admin area is never indexed.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | ORO WORKS Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="bg-midnight text-ink min-h-screen">{children}</div>;
}
