import { useState } from "react";
import { Check } from "lucide-react";
import { Stack } from "@/components/Stack";
import { LEVELS, levelOf } from "@/lib/levels";
// The sample is scored by the same code as a real check
import { scoreRequirements, type Importance } from "../../supabase/functions/analyze-resume/scoring";

const POINTS: Record<Importance, number> = { must: 3, preferred: 2, soft: 1 };
const points = (total: number) => `${total} ${total === 1 ? "point" : "points"}`;

const SAMPLE: { name: string; importance: Importance; met: boolean }[] = [
  { name: "React or Angular", importance: "must", met: true },
  { name: "Python, Java, or Node.js", importance: "must", met: true },
  { name: "Git", importance: "must", met: true },
  { name: "Working toward a CS degree", importance: "must", met: true },
  { name: "SQL databases", importance: "must", met: false },
  { name: "Docker", importance: "preferred", met: false },
  { name: "Cloud platforms", importance: "preferred", met: false },
  { name: "Teamwork", importance: "soft", met: true },
];
const TOTAL = SAMPLE.reduce((sum, item) => sum + POINTS[item.importance], 0);

const SampleScore = () => {
  const [items, setItems] = useState(SAMPLE);
  const { matchScore } = scoreRequirements(items);
  const earned = items.reduce((sum, item) => sum + (item.met ? POINTS[item.importance] : 0), 0);
  const toggle = (name: string) =>
    setItems((list) => list.map((item) => (item.name === name ? { ...item, met: !item.met } : item)));

  return (
    <section className="sample mint" id="sample" aria-labelledby="sample-title">
      <div className="page">
        <h2 id="sample-title">Change the resume, watch the score</h2>
        <fieldset>
          <legend>A made-up job asks for these. Tick what the resume shows</legend>
          {items.map(({ name, importance, met }) => (
            <label key={name}>
              <input type="checkbox" checked={met} onChange={() => toggle(name)} />
              <span className="box" aria-hidden="true">
                <Check size={20} strokeWidth={3} />
              </span>
              <span className="name">{name}</span>
              <span className="worth">{points(POINTS[importance])}</span>
            </label>
          ))}
        </fieldset>
        <div className="outcome">
          <output>
            <span className="sr">Sample score </span>
            <b>{matchScore}</b>
            <span>
              {earned} of {points(TOTAL)}
            </span>
            <span className="level-name">{LEVELS[levelOf(matchScore)].name}</span>
          </output>
          <Stack sheets={TOTAL} lit={earned} score={matchScore} />
        </div>
      </div>
    </section>
  );
};

const Weights = () => (
  <section className="weights white" id="scoring" aria-labelledby="weights-title">
    <div className="page">
      <h2 id="weights-title">What each requirement is worth</h2>
      <dl>
        <div className="w3">
          <dt>Must-haves</dt>
          <dd>
            <b>3 points each</b> Skills, experience and education the posting asks for
          </dd>
        </div>
        <div className="w2">
          <dt>Nice-to-haves</dt>
          <dd>
            <b>2 points each</b> Anything the posting calls preferred or a bonus
          </dd>
        </div>
        <div className="w1">
          <dt>Personal qualities</dt>
          <dd>
            <b>1 point each</b> Such as teamwork or curiosity
          </dd>
        </div>
      </dl>
      <p className="after">
        The AI marks each requirement as met or not met. Code then adds up the points and turns them into a score from 0
        to 100.
      </p>
    </div>
  </section>
);

const Choices = () => (
  <section className="choices coral" aria-labelledby="choices-title">
    <div className="page">
      <h2 id="choices-title">An “or” counts once</h2>
      <p className="posting">
        “A language such as <mark>Python, Java, or Node.js</mark>”
      </p>
      <p className="counts">Counts as one requirement. Any one of them meets it</p>
      <p className="posting">
        “Experience with <mark>HTML</mark>, <mark>CSS</mark> and <mark>Git</mark>”
      </p>
      <p className="counts">Counts as three requirements, one for each skill</p>
    </div>
  </section>
);

const HonestTips = () => (
  <section className="honest plum" aria-labelledby="honest-title">
    <div className="page">
      <div>
        <h2 id="honest-title">Tips you can use truthfully</h2>
        <p className="lead">
          Each check ends with tips for that one job. The AI is told never to suggest claiming experience you may not
          have.
        </p>
      </div>
      <figure>
        <figcaption>Sample tip</figcaption>
        <p className="tip">If you have used Docker, name it in the project where you used it</p>
        <div className="edit">
          <p>
            <span>Before</span> Built a booking dashboard in React
          </p>
          <p>
            <span>After, if it is true</span> Built a booking dashboard in React <mark>and ran it in Docker</mark>
          </p>
        </div>
      </figure>
    </div>
  </section>
);

const Privacy = () => (
  <section className="privacy ink" id="privacy" aria-labelledby="privacy-title">
    <div className="page">
      <h2 id="privacy-title">Where your texts go</h2>
      <ol>
        <li>
          <h3>Your browser</h3>
          <p>A PDF is read here. Only its text is sent, never the file</p>
        </li>
        <li>
          <h3>JobSync</h3>
          <p>Our server passes both texts on and adds up the score. It does not save them</p>
        </li>
        <li>
          <h3>Groq</h3>
          <p>This AI service reads both texts to mark each requirement. Its own privacy policy applies</p>
        </li>
      </ol>
      <p className="after">You can delete your phone number and address before you check. The score does not need them. To limit use, JobSync
        counts checks with a scrambled form of your internet address.</p>
    </div>
  </section>
);

const Limits = () => (
  <section className="limits white" aria-labelledby="limits-title">
    <div className="page">
      <h2 id="limits-title">Good to know before you paste</h2>
      <dl>
        <div>
          <dt>Length</dt>
          <dd>Up to 15,000 characters for the job and 20,000 for your resume</dd>
        </div>
        <div>
          <dt>PDF files</dt>
          <dd>The text must be selectable. If your PDF is a scan, paste the text instead</dd>
        </div>
        <div>
          <dt>Checks</dt>
          <dd>Up to 10 an hour from one internet connection. The whole site shares 200 a day</dd>
        </div>
        <div>
          <dt>Second try</dt>
          <dd>The same resume can score a few points differently, because an AI judges each requirement</dd>
        </div>
      </dl>
    </div>
  </section>
);

export const HomeSections = ({ onStart }: { onStart: () => void }) => (
  <>
    <SampleScore />
    <Weights />
    <Choices />
    <HonestTips />
    <Privacy />
    <Limits />
    <section className="close mint" aria-labelledby="close-title">
      <div className="page">
        <h2 id="close-title">Check your resume before you apply</h2>
        <button className="btn btn-main" type="button" onClick={onStart}>
          Paste a job
        </button>
        <Stack sheets={26} lit={26} />
      </div>
    </section>
  </>
);
