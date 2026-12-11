// Placeholder from the foundation. The clips lane replaces this.
export function ClipPlayer({ path }: { path: string | null }) {
  if (!path) return <p className="text-sm opacity-70">No clip yet.</p>;
  return <p className="text-sm opacity-70">Clip: {path}</p>;
}
