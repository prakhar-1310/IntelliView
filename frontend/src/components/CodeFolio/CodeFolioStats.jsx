function CodeFolioStats({ totals }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {[
        ["Total Questions", totals.questions],
        ["Total Active Days", totals.activeDays],
      ].map(([label, value]) => (
        <div key={label} className="ui-card p-6">
          <p className="text-sm text-black/50 mb-2">{label}</p>
          <p className="ui-stat">{value}</p>
        </div>
      ))}
    </div>
  );
}

export default CodeFolioStats;
