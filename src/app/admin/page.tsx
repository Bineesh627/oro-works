import { redirect } from "next/navigation";

// /admin has no content of its own; the dashboard gate sends visitors to the
// login page when they are signed out.
export const instant = false;

export default function AdminIndex() {
  redirect("/admin/dashboard");
}
