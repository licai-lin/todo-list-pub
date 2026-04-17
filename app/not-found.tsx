export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-[28px] border border-white/10 bg-slate-950/80 p-8 text-center shadow-soft backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cyan-300">
          Not Found
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-slate-100">
          This page does not exist.
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          Head back to the todo workspace and try another route.
        </p>
      </section>
    </main>
  );
}
