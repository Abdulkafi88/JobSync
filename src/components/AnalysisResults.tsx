import { type CSSProperties, useEffect, useRef, useState } from "react";
import { LEVELS, levelOf } from "@/lib/levels";

export interface AnalysisData {
  matchScore: number;
  keySkills: string[];
  improvements: string[];
  missingKeywords: string[];
}

interface AnalysisResultsProps {
  data: AnalysisData;
  /** The number on screen while the score counts up */
  shownScore: number;
  onEdit: () => void;
}

const verdict = ({ matchScore, missingKeywords }: AnalysisData) => {
  const missing = missingKeywords.length;
  const label = LEVELS[levelOf(matchScore)].name;
  if (missing === 0) return matchScore >= 50 ? `${label}, with no keywords missing` : label;
  const joiner = matchScore >= 50 && matchScore < 75 ? ", but " : ", ";
  return `${label}${joiner}${count(missing, "keyword")} missing`;
};

/** "data structures" becomes "Data structures"; names like "iOS" and "npm" keep their own spelling */
const capitalize = (text: string) =>
  /^[a-z]+(?=[\s,/-]|$)/.test(text) && !/^(npm|pnpm|jq|dbt|scikit)\b/i.test(text)
    ? text[0].toUpperCase() + text.slice(1)
    : text;

const count = (total: number, noun: string) => `${total} ${noun}${total === 1 ? "" : "s"}`;

const Tags = ({ items, empty }: { items: string[]; empty: string }) =>
  items.length ? (
    <ul className="tags">
      {items.map((item, index) => (
        <li key={index}>{capitalize(item)}</li>
      ))}
    </ul>
  ) : (
    <p className="none">{empty}</p>
  );

/** The tips pile up while scrolling, but only when every sheet fits on the screen */
const Tips = ({ tips }: { tips: string[] }) => {
  const list = useRef<HTMLOListElement>(null);
  const [piled, setPiled] = useState(false);

  useEffect(() => {
    const ol = list.current;
    if (!ol) return;
    const measure = () => {
      const tallest = Math.max(...Array.from(ol.children, (sheet) => (sheet as HTMLElement).offsetHeight));
      setPiled(tallest + 48 + (tips.length - 1) * 16 <= window.innerHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(ol);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tips]);

  return (
    <ol ref={list} className={piled ? "pile" : undefined}>
      {tips.map((tip, index) => (
        <li key={index} style={{ "--i": index } as CSSProperties}>
          <b aria-hidden="true">{index + 1}</b>
          <p>{tip}</p>
        </li>
      ))}
    </ol>
  );
};

export const AnalysisResults = ({ data, shownScore, onEdit }: AnalysisResultsProps) => (
  <div className="on-results enter">
    <section className="score" aria-labelledby="score-label">
      <h1 className="sr" id="score-label" tabIndex={-1}>
        Match score {data.matchScore} out of 100
      </h1>
      <div className={data.matchScore === 100 ? "num three" : "num"} aria-hidden="true">
        {shownScore}
      </div>
      <p className="of" aria-hidden="true">
        out of 100, and each lit sheet is one point
      </p>
      <p className="verdict">{verdict(data)}</p>
    </section>

    <div className="split light">
      <section className="miss coral">
        <h2>{count(data.missingKeywords.length, "missing keyword")}</h2>
        <Tags items={data.missingKeywords} empty="Nothing missing from this posting" />
      </section>
      <section className="have mint">
        <h2>{count(data.keySkills.length, "matching skill")}</h2>
        <Tags items={data.keySkills} empty="No matching skills found yet" />
      </section>
    </div>

    {data.improvements.length > 0 ? (
      <section className="change" aria-labelledby="change-title">
        <div className="page">
          <div className="lead-in">
            <h2 id="change-title">What to change</h2>
            <button className="btn btn-main" type="button" onClick={onEdit}>
              Edit and check again
            </button>
          </div>
          <Tips tips={data.improvements} />
        </div>
      </section>
    ) : (
      <div className="page again">
        <button className="btn btn-main" type="button" onClick={onEdit}>
          Edit and check again
        </button>
      </div>
    )}
  </div>
);
