import { ArrowLeft, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { LEVELS, levelOf } from "@/lib/levels";

export interface AnalysisData {
  matchScore: number;
  keySkills: string[];
  improvements: string[];
  missingKeywords: string[];
}

interface AnalysisResultsProps {
  data: AnalysisData;
  shownScore: number;
  onEdit: () => void;
}

const capitalize = (text: string) =>
  /^[a-z]+(?=[\s,/-]|$)/.test(text) && !/^(npm|pnpm|jq|dbt|scikit)\b/i.test(text)
    ? text[0].toUpperCase() + text.slice(1)
    : text;

export const AnalysisResults = ({ data, shownScore, onEdit }: AnalysisResultsProps) => {
  const tierName = LEVELS[levelOf(data.matchScore)].name;
  const tierClass = data.matchScore >= 75 ? "is-good" : data.matchScore >= 50 ? "is-mid" : "is-low";
  const barColor = data.matchScore >= 75 ? "#1f4e3d" : data.matchScore >= 50 ? "#5c7c6f" : "#9a6b1e";

  return (
    <div className="app-wrap results-centered">
      <div className="results-panel">
        <section className="res-head" aria-labelledby="score-label">
          <div className="res-head-top">
            <span className={`res-badge ${tierClass}`}>{tierName}</span>
            <button type="button" className="btn-edit-res" onClick={onEdit}>
              <ArrowLeft size={14} aria-hidden="true" />
              Edit texts
            </button>
          </div>

          <h1 className="sr" id="score-label" tabIndex={-1}>
            Match score {data.matchScore} out of 100
          </h1>

          <div className="res-score-row" aria-hidden="true">
            <strong>{shownScore}</strong>
            <span>/ 100</span>
          </div>

          <div className="res-bar" aria-hidden="true">
            <div className="res-bar-fill" style={{ width: `${shownScore}%`, background: barColor }} />
          </div>

          <div className="res-kpis">
            <div>
              <strong>{data.keySkills.length}</strong>
              <span>Matched</span>
            </div>
            <div>
              <strong>{data.missingKeywords.length}</strong>
              <span>Missing</span>
            </div>
            <div>
              <strong>{data.improvements.length}</strong>
              <span>Tips</span>
            </div>
          </div>
        </section>

        <div className="res-cols">
          <section className="res-block" aria-labelledby="missing-heading">
            <h2 id="missing-heading">
              <AlertTriangle size={15} className="ic-miss" aria-hidden="true" />
              Missing keywords
            </h2>
            {data.missingKeywords.length ? (
              <ul className="res-chips">
                {data.missingKeywords.map((item, i) => (
                  <li key={i} className="res-chip is-miss">
                    {capitalize(item)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="res-empty">Nothing missing from this posting.</p>
            )}
          </section>

          <section className="res-block" aria-labelledby="matching-heading">
            <h2 id="matching-heading">
              <CheckCircle2 size={15} className="ic-good" aria-hidden="true" />
              Matching skills
            </h2>
            {data.keySkills.length ? (
              <ul className="res-chips">
                {data.keySkills.map((item, i) => (
                  <li key={i} className="res-chip is-good">
                    {capitalize(item)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="res-empty">No matching skills found yet.</p>
            )}
          </section>
        </div>

        <section className="res-block" aria-labelledby="change-title">
          <h2 id="change-title">
            <Sparkles size={15} className="ic-accent" aria-hidden="true" />
            What to change
          </h2>
          {data.improvements.length > 0 ? (
            <ol className="res-tips">
              {data.improvements.map((tip, i) => (
                <li key={i}>
                  <span className="res-tip-n" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p>{tip}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="res-empty">No extra edits suggested for this posting.</p>
          )}
        </section>
      </div>
    </div>
  );
};
