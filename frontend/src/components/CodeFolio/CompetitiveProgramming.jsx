import { SiCodeforces } from "react-icons/si";

function CompetitiveProgramming({ codeforcesProblems }) {
  return (
    <div className="ui-card p-6">
      <h2 className="ui-card-title mb-4">Competitive Programming</h2>

      <div className="flex items-center gap-3">
        <SiCodeforces className="text-blue-500 text-2xl" />
        <span className="text-sm font-medium text-neutral">Codeforces problems solved</span>
        <span className="ui-stat ml-auto">{codeforcesProblems || 0}</span>
      </div>
    </div>
  );
}

export default CompetitiveProgramming;
