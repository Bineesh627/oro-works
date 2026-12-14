// Resets the in-memory mock database once before the run.
export default async function globalSetup() {
  const res = await fetch("http://127.0.0.1:54321/__reset");
  if (!res.ok) throw new Error("Mock Supabase is not running (start it with scripts/e2e.sh).");
}
