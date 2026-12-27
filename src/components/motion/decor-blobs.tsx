/** Soft blobs for landing and login only. Motion is transform, and stops under reduced motion. */
export function DecorBlobs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <span className="decor-blob -left-16 -top-10 bg-primary/30" />
      <span className="decor-blob -right-10 top-24 bg-[color-mix(in_srgb,var(--info)_28%,transparent)] [animation-delay:1.2s]" />
    </div>
  );
}
