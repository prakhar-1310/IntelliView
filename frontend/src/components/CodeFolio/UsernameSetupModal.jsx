import { useState } from "react";
import { X, Save } from "lucide-react";

const FIELDS = [
  { name: "leetcode", label: "LeetCode Username", placeholder: "e.g., prakhar-1330" },
  { name: "codeforces", label: "CodeForces Username", placeholder: "e.g., prakhar" },
  { name: "codechef", label: "CodeChef Username (statistics coming soon)", placeholder: "e.g., prakhar" },
  { name: "location", label: "Location", placeholder: "e.g., India" },
  { name: "university", label: "University", placeholder: "e.g., GLA University" },
  { name: "about", label: "About", placeholder: "Tell us about yourself...", multiline: true },
];

function UsernameSetupModal({ onClose, onSave, existingUsernames }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(({ name }) => [name, existingUsernames?.[name] || ""]))
  );

  const handleSave = () => {
    onSave(values);
    onClose();
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-light text-primary">Setup Platform Usernames</h2>
          <button onClick={onClose} aria-label="Close" className="p-2 hover:bg-gray-50 rounded-lg transition-colors">
            <X className="w-5 h-5 text-neutral/60" />
          </button>
        </div>

        <p className="text-sm text-neutral/60 mb-6">
          Enter your usernames for each coding platform and your profile information to track your progress.
        </p>

        <div className="space-y-4">
          {FIELDS.map(({ name, label, placeholder, multiline }) => {
            const Field = multiline ? "textarea" : "input";
            return (
              <div key={name}>
                <label htmlFor={`codefolio-${name}`} className="block text-sm font-semibold text-neutral mb-2">
                  {label}
                </label>
                <Field
                  id={`codefolio-${name}`}
                  value={values[name]}
                  onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                  placeholder={placeholder}
                  rows={multiline ? 3 : undefined}
                  className="ui-input resize-none"
                />
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="ui-btn ui-btn-outline flex-1">
            Cancel
          </button>
          <button onClick={handleSave} className="ui-btn ui-btn-primary flex-1">
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

export default UsernameSetupModal;
