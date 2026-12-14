import { LogOut } from "lucide-react";
import { signOut } from "@/features/auth/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="text-ink-soft hover:text-cyan flex min-h-11 items-center gap-2 text-sm focus-visible:outline-2"
      >
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </form>
  );
}
