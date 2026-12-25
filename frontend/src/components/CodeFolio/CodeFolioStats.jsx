function CodeFolioStats({ stats }) {
  const statCards = [
    { label: "Total Questions", value: stats.totalQuestions || 0 },
    { label: "Total Active Days", value: stats.totalActivedays || 0 },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {statCards.map((card) => (
        <div key={card.label} className="ui-card p-6">
          <p className="text-sm text-black/50 mb-2">{card.label}</p>
          <p className="ui-stat">{card.value}</p>
        </div>
      ))}
    </div>
  );
}

export default CodeFolioStats;
