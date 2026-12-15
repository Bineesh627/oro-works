// A template re-mounts on every navigation, so each page fades in smoothly.
// Opacity only: no transform, so fixed-position children keep working.
export default function PublicTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="page-in">{children}</div>;
}
