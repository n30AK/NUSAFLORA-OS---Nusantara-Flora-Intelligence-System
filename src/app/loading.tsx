export default function Loading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat…</span>
      <div className="nf-skeleton h-32 w-full" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="nf-skeleton h-20" />
        <div className="nf-skeleton h-20" />
        <div className="nf-skeleton h-20" />
        <div className="nf-skeleton h-20" />
      </div>
      <div className="nf-skeleton h-40 w-full" />
    </div>
  );
}
