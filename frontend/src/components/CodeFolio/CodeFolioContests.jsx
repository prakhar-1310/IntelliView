import { SiLeetcode, SiCodeforces } from "react-icons/si";

const MAX_BADGES = 4;

function PlatformRow({ icon, name, contests, borderColor }) {
  return (
    <div className={`flex items-center justify-between py-2 border-l-4 pl-4 ${borderColor}`}>
      <span className="text-sm font-medium text-neutral flex items-center gap-2">
        {icon}
        {name}
      </span>
      <span className="text-xl font-bold text-neutral">{contests}</span>
    </div>
  );
}

function CodeFolioContests({ total, leetcode, codeforces }) {
  const badges = leetcode?.badges || [];

  return (
    <div className="ui-card p-6 space-y-6">
      {/* Total Contests */}
      <div>
        <p className="text-sm text-black/50 mb-2">Total Contests</p>
        <p className="ui-stat mb-6">{total}</p>

        <div className="space-y-3">
          {leetcode && (
            <PlatformRow
              icon={<SiLeetcode className="text-orange-500 text-lg" />}
              name="LeetCode"
              contests={leetcode.contests}
              borderColor="border-orange-500"
            />
          )}
          {codeforces && (
            <PlatformRow
              icon={<SiCodeforces className="text-blue-500 text-lg" />}
              name="CodeForces"
              contests={codeforces.contests}
              borderColor="border-blue-500"
            />
          )}
        </div>
      </div>

      {/* Awards Section */}
      <div className="mt-6">
        <h3 className="ui-card-title mb-1">Awards</h3>
        <p className="text-sm text-neutral/60 mb-4">{badges.length}</p>
        <div className="flex gap-3 flex-wrap">
          {badges.length > 0 ? (
            badges.slice(0, MAX_BADGES).map((badge) => (
              <div 
                key={badge.id} 
                className="relative group"
                title={badge.displayName || badge.name}
              >
                <img 
                  src={badge.icon} 
                  alt={badge.displayName || badge.name}
                  className="w-16 h-16 rounded-lg hover:scale-110 transition-transform object-cover"
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64"%3E%3Crect width="64" height="64" fill="%23ddd"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-size="24"%3E🏆%3C/text%3E%3C/svg%3E';
                  }}
                />
                {badge.hoverText && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-neutral text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                    {badge.hoverText}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-sm text-neutral/60">
              No awards earned yet. Keep solving problems to earn badges!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CodeFolioContests;
