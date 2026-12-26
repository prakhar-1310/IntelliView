import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

function CodeFolioProblems({ leetcode }) {
  const levels = [
    { name: "Easy", value: leetcode.easy, color: "#00b894" },
    { name: "Medium", value: leetcode.medium, color: "#fdcb6e" },
    { name: "Hard", value: leetcode.hard, color: "#d63031" },
  ];

  return (
    <div className="ui-card p-6">
      <h2 className="ui-card-title mb-1">Problems Solved</h2>
      <p className="text-sm text-neutral/85 mb-4">DSA</p>

      <div className="relative w-40 h-40 mx-auto mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={levels}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={75}
              paddingAngle={2}
              dataKey="value"
              isAnimationActive={false}
            >
              {levels.map(({ name, color }) => (
                <Cell key={name} fill={color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <p className="ui-stat absolute inset-0 flex items-center justify-center">{leetcode.problemsSolved}</p>
      </div>

      <div className="space-y-3">
        {levels.map(({ name, value, color }) => (
          <div key={name} className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-sm font-medium text-neutral">{name}</span>
            <span className="text-lg font-bold text-neutral ml-auto">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CodeFolioProblems;
