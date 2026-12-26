import { useState } from "react";
import { XIcon } from "lucide-react";

/** Asks for the candidate's email address. Render it only while it is open. */
export default function InviteModal({ onClose, onInvite, isSending }) {
  const [email, setEmail] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onInvite(email.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/20" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="ui-card-title">Invite a candidate</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 hover:bg-gray-200 rounded-lg transition-colors">
            <XIcon className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="invite-email" className="ui-label mb-2">
            Email address
          </label>
          <input
            id="invite-email"
            type="email"
            required
            autoFocus
            maxLength={254}
            placeholder="candidate@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="ui-input"
          />
          <p className="text-xs text-gray-500 mt-2">
            They get the join link and the room code. They see your name, and their reply goes to your email address.
          </p>

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={onClose} className="ui-btn ui-btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={isSending} className="ui-btn ui-btn-primary">
              {isSending ? "Sending..." : "Send invitation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
