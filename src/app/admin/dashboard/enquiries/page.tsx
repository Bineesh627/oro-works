import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
import { EnquiryList } from "@/components/admin/enquiry-list";
import { ListSkeleton } from "@/components/admin/skeletons";
import { getAdminEnquiries } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Enquiries" };

export default function EnquiriesPage() {
  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Messages sent through the contact form."
      />
      <Suspense fallback={<ListSkeleton />}>
        <Enquiries />
      </Suspense>
    </>
  );
}

async function Enquiries() {
  const enquiries = await getAdminEnquiries();
  return <EnquiryList enquiries={enquiries} />;
}
