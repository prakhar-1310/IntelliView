import { MapPin, GraduationCap } from "lucide-react";
import { SiLeetcode, SiCodeforces } from "react-icons/si";
import { useState } from "react";

const PLATFORMS = [
  { key: "leetcode", name: "LeetCode", color: "bg-orange-500/10 text-orange-500", icon: <SiLeetcode /> },
  { key: "codeforces", name: "CodeForces", color: "bg-blue-500/10 text-blue-500", icon: <SiCodeforces /> },
  { key: "codechef", name: "CodeChef", color: "bg-purple-500/10 text-purple-500 font-bold", icon: "CC" },
];

function CodeFolioProfile({ user, usernames, onOpenCard }) {
  const [isProblemSolvingOpen, setIsProblemSolvingOpen] = useState(true);

  return (
    <div className="ui-card overflow-hidden">
      {/* Profile Header */}
      <div className="relative">
        <div className="h-20 bg-linear-to-r from-primary to-secondary"></div>
        <div className="absolute -bottom-12 left-6">
          <img
            src={user.imageUrl}
            alt="Profile"
            className="w-24 h-24 rounded-full border-4 border-white shadow-lg"
          />
        </div>
      </div>

      {/* Profile Info */}
      <div className="pt-16 px-6 pb-6">
        <div className="flex items-center gap-2 mb-1">
          <h2 className="text-2xl font-normal text-primary">
            {user.firstName} {user.lastName}
          </h2>
          <div className="w-5 h-5 bg-success rounded-full flex items-center justify-center">
            <span className="text-white text-xs">✓</span>
          </div>
        </div>
        <p className="text-sm text-neutral/85 mb-4">@{user.username || user.primaryEmailAddress?.emailAddress?.split('@')[0] || "user"}</p>

        {/* Get CodeFolio Card Button */}
        <button 
          onClick={onOpenCard}
          className="ui-btn ui-btn-gold w-full mb-4"
        >
          Get your CodeFolio Card
        </button>

        {/* Location & University */}
        <div className="space-y-2 mb-6">
          {usernames.location && (
            <div className="flex items-center gap-2 text-sm text-neutral/85">
              <MapPin className="w-4 h-4" />
              <span>{usernames.location}</span>
            </div>
          )}
          {usernames.university && (
            <div className="flex items-center gap-2 text-sm text-neutral/85">
              <GraduationCap className="w-4 h-4" />
              <span>{usernames.university}</span>
            </div>
          )}
        </div>

        {/* About Section */}
        {usernames.about && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="ui-label">About</h3>
            </div>
            <p className="text-sm text-neutral/85">{usernames.about}</p>
          </div>
        )}

        {/* Problem Solving Stats */}
          <div className="mb-6">
            <button 
              onClick={() => setIsProblemSolvingOpen(!isProblemSolvingOpen)}
              className="w-full flex items-center justify-between p-3 bg-white rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span className="text-sm font-semibold text-neutral">Problem Solving Stats</span>
              <span className={`text-neutral/85 transition-transform ${isProblemSolvingOpen ? 'rotate-180' : ''}`}>▼</span>
            </button>
            {isProblemSolvingOpen && (
              <div className="mt-2 space-y-2">
                {PLATFORMS.filter(({ key }) => usernames[key]).map(({ key, name, color, icon }) => (
                  <div key={key} className="flex items-center gap-3 p-2">
                    <div className={`w-6 h-6 rounded flex items-center justify-center text-sm ${color}`}>{icon}</div>
                    <span className="text-sm text-neutral flex-1">{name}</span>
                    <span className="text-xs text-neutral/85">@{usernames[key]}</span>
                    <div className="w-5 h-5 bg-success rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
      </div>
    </div>
  );
}

export default CodeFolioProfile;
