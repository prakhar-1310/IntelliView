import { useState } from "react";
import { X, Save } from "lucide-react";

function UsernameSetupModal({ isOpen, onClose, onSave, existingUsernames }) {
  const [usernames, setUsernames] = useState({
    leetcode: existingUsernames?.leetcode || "",
    codeforces: existingUsernames?.codeforces || "",
    codechef: existingUsernames?.codechef || "",
    location: existingUsernames?.location || "",
    university: existingUsernames?.university || "",
    about: existingUsernames?.about || "",
  });

  const handleSave = () => {
    onSave(usernames);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-light text-primary">
            Setup Platform Usernames
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-neutral/60" />
          </button>
        </div>

        <p className="text-sm text-neutral/60 mb-6">
          Enter your usernames for each coding platform and your profile information to track your progress.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              LeetCode Username
            </label>
            <input
              type="text"
              value={usernames.leetcode}
              onChange={(e) =>
                setUsernames({ ...usernames, leetcode: e.target.value })
              }
              placeholder="e.g., prakhar-1330"
              className="ui-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              CodeForces Username
            </label>
            <input
              type="text"
              value={usernames.codeforces}
              onChange={(e) =>
                setUsernames({ ...usernames, codeforces: e.target.value })
              }
              placeholder="e.g., prakhar"
              className="ui-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              CodeChef Username
            </label>
            <input
              type="text"
              value={usernames.codechef}
              onChange={(e) =>
                setUsernames({ ...usernames, codechef: e.target.value })
              }
              placeholder="e.g., prakhar"
              className="ui-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              Location
            </label>
            <input
              type="text"
              value={usernames.location}
              onChange={(e) =>
                setUsernames({ ...usernames, location: e.target.value })
              }
              placeholder="e.g., India"
              className="ui-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              University
            </label>
            <input
              type="text"
              value={usernames.university}
              onChange={(e) =>
                setUsernames({ ...usernames, university: e.target.value })
              }
              placeholder="e.g., GLA University"
              className="ui-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-neutral mb-2">
              About
            </label>
            <textarea
              value={usernames.about}
              onChange={(e) =>
                setUsernames({ ...usernames, about: e.target.value })
              }
              placeholder="Tell us about yourself..."
              rows={3}
              className="ui-input resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="ui-btn ui-btn-outline flex-1"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="ui-btn ui-btn-primary flex-1"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

export default UsernameSetupModal;
