import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { EnquiryList } from "@/components/admin/enquiry-list";
import { getAdminEnquiries } from "@/features/admin/queries";

// Admin screens are per-user, per-request data behind a login: they are not
// meant to be prerendered, so skip instant-navigation validation here.
export const instant = false;

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  const enquiries = await getAdminEnquiries();
  return (
    <>
      <PageHeader title="Enquiries" description="Messages sent through the contact form." />
      <EnquiryList enquiries={enquiries} />
    </>
  );
}
