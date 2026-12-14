import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-line bg-card hover:border-cyan/60 rounded-2xl border p-6 transition-colors duration-300",
        className,
      )}
      {...props}
    />
  );
}
