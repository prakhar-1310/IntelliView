export default function Usage({ runs, monthlyRuns }) {
  const percent = Math.min((runs / monthlyRuns) * 100, 100);

  return (
    <section className="card space-y-4 md:col-span-2">
      <h2 className="card-title">Runs this month</h2>
      <p className="text-3xl font-serif text-primary">
        {runs.toLocaleString("en-US")}
        <span className="text-base text-black/50"> of {monthlyRuns.toLocaleString("en-US")}</span>
      </p>
      <div className="h-2 rounded-full bg-black/5 overflow-hidden">
        <div className={`h-full ${percent > 80 ? "bg-error" : "bg-secondary"}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-black/50">
        The limit of Vercel&apos;s free plan. If it is used up, Vercel pauses all runs until 30 days have passed. Vercel
        counts from your first run, so its number can differ from this one.
      </p>
    </section>
  );
}
