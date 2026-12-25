import { SiLeetcode, SiCodeforces } from "react-icons/si";

function RankingRow({ icon, color, platform, rating, maxRating, rank }) {
  return (
    <div className="flex items-center gap-4">
      <div className={`size-14 shrink-0 rounded-lg flex items-center justify-center text-white text-3xl ${color}`}>
        {icon}
      </div>
      <div>
        <h3 className="ui-label">{platform}</h3>
        {rating ? (
          <>
            <p className="ui-stat">{rating}</p>
            <p className="text-sm text-black/50 capitalize">
              {[rank, maxRating && `max ${maxRating}`].filter(Boolean).join(" · ")}
            </p>
          </>
        ) : (
          <p className="text-sm text-black/50 mt-1">No contest rating yet</p>
        )}
      </div>
    </div>
  );
}

function ContestRankings({ leetcodeRating, codeforcesRating, codeforcesMaxRating, codeforcesRank, hasLeetCode, hasCodeForces }) {
  return (
    <div className="ui-card p-6">
      <h2 className="ui-card-title mb-6">Contest Rankings</h2>

      <div className="space-y-6">
        {hasLeetCode && (
          <RankingRow icon={<SiLeetcode />} color="bg-orange-500" platform="LeetCode" rating={leetcodeRating} />
        )}
        {hasCodeForces && (
          <RankingRow
            icon={<SiCodeforces />}
            color="bg-blue-500"
            platform="Codeforces"
            rating={codeforcesRating}
            maxRating={codeforcesMaxRating}
            rank={codeforcesRank}
          />
        )}
      </div>
    </div>
  );
}

export default ContestRankings;
