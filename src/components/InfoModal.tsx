import { useEffect } from "react";
import { X } from "lucide-react";

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
}

export function InfoModal({ open, onClose }: InfoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="info-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 id="info-modal-title">How JobSync works</h2>
            <p>Fair scoring, clear privacy, and usage limits.</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-section">
            <h3>Weighted scoring</h3>
            <div className="modal-weights">
              <div>
                <strong>3 pts</strong>
                <span>Must-haves</span>
              </div>
              <div>
                <strong>2 pts</strong>
                <span>Nice-to-haves</span>
              </div>
              <div>
                <strong>1 pt</strong>
                <span>Soft qualities</span>
              </div>
            </div>
            <p>
              Alternatives like “Python, Java, or Node.js” count as one requirement. The AI marks each
              item met or not met; code calculates the 0–100 score. Suggestions never ask you to claim
              experience you don’t have.
            </p>
          </div>

          <div className="modal-section">
            <h3>Where your texts go</h3>
            <p>
              PDF text is extracted in your browser — only the text is sent, never the file. JobSync
              forwards both texts to <strong>Groq</strong> for analysis and does not save them. You can
              remove your phone number and address before checking.
            </p>
          </div>

          <div className="modal-section">
            <h3>Limits</h3>
            <ul className="modal-list">
              <li>15,000 characters max for the job posting, 20,000 for your resume.</li>
              <li>Selectable PDFs only — paste text if your PDF is a scan.</li>
              <li>10 checks per hour per connection (200 per day site-wide).</li>
              <li>Scores may shift a few points between runs.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
