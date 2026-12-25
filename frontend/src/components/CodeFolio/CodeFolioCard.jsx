import { useRef } from "react";
import { X, Download, Share2 } from "lucide-react";
import { SiLeetcode, SiCodeforces } from "react-icons/si";
import html2canvas from "html2canvas";
import toast from "react-hot-toast";

// Colours are written inline because html2canvas cannot read all modern CSS colour formats
const WHITE = { color: "#ffffff" };
const SOFT = { color: "rgba(255, 255, 255, 0.8)" };
const GLASS = { backgroundColor: "rgba(255, 255, 255, 0.2)", border: "1px solid rgba(255, 255, 255, 0.3)" };

/** A number with a bar showing how it compares to `max`. */
function StatBar({ label, value, max, color, large }) {
  return (
    <div>
      <div className={`flex justify-between ${large ? "items-center mb-1.5" : "text-sm mb-1"}`}>
        <span className={large ? "font-medium text-base" : ""} style={SOFT}>
          {label}
        </span>
        <span className={`font-bold ${large ? "text-xl" : "text-base"}`} style={WHITE}>
          {value}
        </span>
      </div>
      <div className="w-full rounded-full h-2.5" style={{ backgroundColor: "rgba(255, 255, 255, 0.2)" }}>
        <div
          className="h-2.5 rounded-full"
          style={{ width: `${Math.min((value / Math.max(max, 1)) * 100, 100)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function PlatformPanel({ icon, name, iconColor, children }) {
  return (
    <div className="backdrop-blur-lg rounded-xl p-4" style={GLASS}>
      <div className="flex items-center gap-2.5 mb-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold"
          style={{ ...WHITE, backgroundColor: iconColor }}
        >
          {icon}
        </div>
        <span className="font-bold text-lg" style={WHITE}>
          {name}
        </span>
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function CodeFolioCard({ onClose, user, usernames, totals, leetcode, codeforces }) {
  const cardRef = useRef(null);
  const handle = user.username || user.primaryEmailAddress?.emailAddress?.split("@")[0] || "user";
  const fileName = `codefolio-${user.username || "card"}.png`;

  const createImage = async () => {
    const canvas = await html2canvas(cardRef.current, { backgroundColor: "#6366f1", scale: 2, useCORS: true });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The image could not be created");
    return blob;
  };

  const handleDownload = async () => {
    const id = toast.loading("Generating image...");
    try {
      const url = URL.createObjectURL(await createImage());
      const link = document.createElement("a");
      link.download = fileName;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); // after the browser has started the download
      toast.success("Card downloaded successfully!", { id });
    } catch (error) {
      toast.error(`Failed to download: ${error.message}`, { id });
    }
  };

  const handleShare = async () => {
    const id = toast.loading("Preparing to share...");
    try {
      const blob = await createImage();
      const files = [new File([blob], fileName, { type: "image/png" })];

      if (navigator.canShare?.({ files })) {
        await navigator.share({ files, title: "My CodeFolio Card", text: "Check out my coding stats!" });
        toast.success("Shared successfully!", { id });
      } else {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Card copied to clipboard!", { id });
      }
    } catch (error) {
      if (error.name === "AbortError") return toast.dismiss(id); // the user closed the share window
      toast.error("Unable to share. Please try download instead.", { id });
    }
  };

  const actionClass = "px-4 py-2 text-white rounded-lg transition-colors flex items-center gap-2";

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
      <div className="max-w-6xl w-full">
        <div className="flex justify-end gap-2 mb-4">
          <button onClick={handleDownload} className={`${actionClass} bg-primary hover:bg-primary/90`}>
            <Download className="w-4 h-4" />
            Download
          </button>
          <button onClick={handleShare} className={`${actionClass} bg-success hover:bg-success/90`}>
            <Share2 className="w-4 h-4" />
            Share
          </button>
          <button onClick={onClose} className={`${actionClass} bg-error hover:bg-error/90`}>
            <X className="w-4 h-4" />
            Close
          </button>
        </div>

        {/* The card itself, 16:9 */}
        <div
          ref={cardRef}
          className="w-full aspect-video rounded-2xl shadow-2xl overflow-hidden relative"
          style={{ background: "linear-gradient(to bottom right, #4f46e5, #9333ea, #ec4899)" }}
        >
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
              backgroundSize: "40px 40px",
            }}
          />

          <div className="relative h-full p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4">
                <img
                  src={user.imageUrl}
                  alt="Profile"
                  className="w-16 h-16 rounded-full border-2 border-white shadow-lg"
                />
                <div>
                  <h1 className="text-3xl font-bold mb-1" style={WHITE}>
                    {user.firstName} {user.lastName}
                  </h1>
                  <p className="text-base" style={SOFT}>
                    @{handle}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold mb-1" style={WHITE}>
                  CodeFolio
                </div>
                <div className="text-base" style={SOFT}>
                  Coding Stats Card
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3">
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  ["Total Questions", totals.questions],
                  ["Active Days", totals.activeDays],
                  ["Contests", totals.contests],
                ].map(([label, value]) => (
                  <div key={label} className="backdrop-blur-lg rounded-xl p-3" style={GLASS}>
                    <div className="text-base mb-2" style={SOFT}>
                      {label}
                    </div>
                    <div className="text-5xl font-bold" style={WHITE}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="backdrop-blur-lg rounded-xl p-3" style={GLASS}>
                <div className="font-bold text-base mb-2" style={WHITE}>
                  Question Difficulty
                </div>
                <div className="space-y-2">
                  {[
                    ["Easy", leetcode?.easy, "#4ade80"],
                    ["Medium", leetcode?.medium, "#facc15"],
                    ["Hard", leetcode?.hard, "#f87171"],
                  ].map(([label, value = 0, color]) => (
                    <StatBar key={label} label={label} value={value} max={totals.questions} color={color} large />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {leetcode && (
                <PlatformPanel icon={<SiLeetcode />} name="LeetCode" iconColor="#f97316">
                  <StatBar label="Rating" value={leetcode.rating} max={3000} color="#fb923c" />
                  <StatBar label="Problems Solved" value={leetcode.problemsSolved} max={3000} color="#4ade80" />
                  <StatBar label="Badges" value={leetcode.badges.length} max={20} color="#facc15" />
                </PlatformPanel>
              )}

              {codeforces && (
                <PlatformPanel icon={<SiCodeforces />} name="CodeForces" iconColor="#3b82f6">
                  <StatBar label="Rating" value={codeforces.rating} max={3000} color="#60a5fa" />
                  <StatBar label="Problems Solved" value={codeforces.problemsSolved} max={3000} color="#4ade80" />
                  <div className="flex justify-between text-sm">
                    <span style={SOFT}>Rank</span>
                    <span className="font-bold text-base capitalize" style={WHITE}>
                      {codeforces.rank}
                    </span>
                  </div>
                </PlatformPanel>
              )}

              {/* only when there is a free place next to one other platform */}
              {usernames.codechef && !(leetcode && codeforces) && (
                <PlatformPanel icon={<span className="text-sm">CC</span>} name="CodeChef" iconColor="#92400e">
                  <div className="flex justify-between text-sm">
                    <span style={SOFT}>Username:</span>
                    <span className="font-bold" style={WHITE}>
                      {usernames.codechef}
                    </span>
                  </div>
                </PlatformPanel>
              )}
            </div>

            <div
              className="mt-3 pt-3 text-center text-base font-medium"
              style={{ ...SOFT, borderTop: "1px solid rgba(255, 255, 255, 0.2)" }}
            >
              Generated from IntelliView • {new Date().toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CodeFolioCard;
