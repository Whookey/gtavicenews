export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <h1 className="font-display text-8xl sm:text-9xl neon-text-pink animate-flicker mb-4">
        WASTED
      </h1>
      <p className="font-display text-2xl tracking-widest uppercase text-ink-muted mb-8">
        404 — Page Not Found
      </p>
      <a href="/tr" className="btn-neon">
        Back to Home
      </a>
    </div>
  );
}
