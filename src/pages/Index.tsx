import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Upload } from "lucide-react";
import { AnalysisData, AnalysisResults } from "@/components/AnalysisResults";
import { HomeSections } from "@/components/HomeSections";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { LEVELS, levelOf } from "@/lib/levels";
import { readPdf } from "@/lib/readPdf";
import type { PagesScene, SceneView } from "@/scene/pages";
import "./Index.css";

const PRIVACY_NOTE = "Your resume and the job description are sent to an AI service (Groq) for analysis";
const FAILED = "The check did not finish. Your texts are still here, so you can try again";
const MAX_JOB = 15000;
const MAX_RESUME = 20000;
const RESULTS_HASH = "#results";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestAnalysis(jobDescription: string, resume: string): Promise<AnalysisData> {
  const { data, error } = await supabase.functions.invoke("analyze-resume", {
    body: { jobDescription, resume },
  });

  if (error) {
    const response = (error as { context?: Response }).context;
    if (!(response instanceof Response)) {
      throw new Error("Could not reach JobSync. Check your connection and try again");
    }
    const body = await response.json().catch(() => null);
    // The server's general message says less than ours
    throw new Error(!body?.error || body.error.startsWith("Analysis failed") ? FAILED : body.error);
  }
  if (!data || typeof data.matchScore !== "number") throw new Error(FAILED);

  return {
    matchScore: Math.min(100, Math.max(0, Math.round(data.matchScore))),
    keySkills: (data.keySkills ?? []).map(String),
    missingKeywords: (data.missingKeywords ?? []).map(String),
    improvements: (data.improvements ?? []).map(String),
  };
}

const Index = () => {
  const [jobDescription, setJobDescription] = useState("");
  const [resume, setResume] = useState("");
  const [results, setResults] = useState<AnalysisData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [problem, setProblem] = useState("");
  const [wrongField, setWrongField] = useState<"job" | "resume" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [fileNote, setFileNote] = useState("");
  const [shownScore, setShownScore] = useState(0);
  const [scene, setScene] = useState<PagesScene | null>(null);
  const [is3d, setIs3d] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const levelsRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const jobRef = useRef<HTMLTextAreaElement>(null);
  const resumeRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // The results have their own address, so the browser's back button returns to the form
  const { hash } = useLocation();
  const navigate = useNavigate();
  const view: SceneView = isAnalyzing ? "wait" : hash === RESULTS_HASH && results ? "results" : "input";

  // The 3D scene loads after the page, so the form is usable straight away
  useEffect(() => {
    let current: PagesScene | null = null;
    let closed = false;
    const show = (made: { scene: PagesScene; is3d: boolean }) => {
      if (closed) return made.scene.dispose();
      current?.dispose();
      current = made.scene;
      setScene(made.scene);
      setIs3d(made.is3d);
    };

    import("@/scene/pages")
      .then(async ({ createScene, createStill }) => {
        const stage = stageRef.current;
        const levels = levelsRef.current;
        if (closed || !stage || !levels || !headlineRef.current || !subRef.current) return;
        show(
          await createScene({
            stage,
            levels,
            headline: headlineRef.current,
            sub: subRef.current,
            onLost: () => show(createStill(stage, levels)),
          }),
        );
      })
      .catch((error) => console.warn("Background scene did not load:", error));

    return () => {
      closed = true;
      current?.dispose();
    };
  }, []);

  useEffect(() => {
    scene?.mode(view, reducedMotion());
    if (view !== "results") scene?.lit(100);
  }, [scene, view]);

  // Count up to the score while the sheets light up
  useEffect(() => {
    if (view !== "results" || !results) return;
    const end = results.matchScore;
    const show = (value: number) => {
      setShownScore(Math.round(value));
      scene?.lit(value);
    };
    if (reducedMotion()) return show(end);

    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 1300));
      show(end * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [scene, view, results]);

  // Each view starts at the top, with keyboard and screen reader focus in the right place
  const previousView = useRef<SceneView>(view);
  useEffect(() => {
    if (previousView.current === view) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (view === "results") document.getElementById("score-label")?.focus({ preventScroll: true });
    if (view === "input") resumeRef.current?.focus({ preventScroll: true });
    previousView.current = view;
  }, [view]);

  // On phones the message can be off the screen
  useEffect(() => {
    if (view === "input" && problem) document.querySelector(".foot .err")?.scrollIntoView({ block: "nearest" });
  }, [view, problem, attempt]);

  const clearProblem = () => {
    setProblem("");
    setWrongField(null);
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    if (file.type !== "application/pdf") return setFileNote("Choose a PDF file");

    setFileNote(`Reading ${file.name}`);
    try {
      const text = await readPdf(file);
      if (!text) return setFileNote("No text found in this PDF. It may be a scan, so paste the text instead");
      setResume(text);
      clearProblem();
      setFileNote(`${file.name} added`);
    } catch (error) {
      console.error("Error processing PDF:", error);
      setFileNote("This PDF could not be read. Paste the text instead");
    }
  };

  const handleAnalyze = async (event: FormEvent) => {
    event.preventDefault();
    if (isAnalyzing) return;
    setAttempt((count) => count + 1);

    if (!jobDescription.trim() || !resume.trim()) {
      setProblem("Add both the job description and your resume");
      const field = jobDescription.trim() ? "resume" : "job";
      setWrongField(field);
      (field === "job" ? jobRef : resumeRef).current?.focus();
      return;
    }
    if (jobDescription.length > MAX_JOB) {
      setProblem(`The job description is over ${MAX_JOB.toLocaleString("en-US")} characters. Shorten it and try again`);
      setWrongField("job");
      jobRef.current?.focus();
      return;
    }
    if (resume.length > MAX_RESUME) {
      setProblem(`Your resume is over ${MAX_RESUME.toLocaleString("en-US")} characters. Shorten it and try again`);
      setWrongField("resume");
      resumeRef.current?.focus();
      return;
    }

    clearProblem();
    scene?.resume(resume);
    setIsAnalyzing(true);
    try {
      // Give the sheets time to gather, even when the answer comes back at once
      const [data] = await Promise.all([requestAnalysis(jobDescription, resume), pause(reducedMotion() ? 0 : 1600)]);
      setShownScore(0);
      setResults(data);
      // Back should return to the form, not to a section opened from the menu
      if (hash) navigate("/", { replace: true });
      navigate({ hash: RESULTS_HASH });
    } catch (error) {
      console.error("Analysis error:", error);
      setProblem(error instanceof Error ? error.message : FAILED);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleEdit = useCallback(() => navigate("/"), [navigate]);

  const handleStart = () => {
    document.querySelector(".tool")?.scrollIntoView({ block: "start" });
    jobRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={is3d ? "jobsync gl" : "jobsync"} data-view={view}>
      <div className="stage" ref={stageRef} aria-hidden="true" />
      <div className="levels on-results" ref={levelsRef} aria-hidden="true">
        {LEVELS.map(({ name }, level) => (
          <span key={name} className={level === levelOf(shownScore) ? "now" : undefined}>
            {name}
          </span>
        ))}
      </div>

      <header>
        <Logo />
        <nav className="on-input" aria-label="On this page">
          <a href="#sample">Try a sample</a>
          <a href="#scoring">How scoring works</a>
          <a href="#privacy">Privacy</a>
        </nav>
        <button className="btn btn-white on-results" type="button" onClick={handleEdit}>
          Edit texts
        </button>
      </header>

      <main>
        <div className="on-input enter">
          <div className="wrap hero">
          <div className="pitch">
            <h1 ref={headlineRef}>
              Get out <br />
              of the <br />
              pile
            </h1>
            <p ref={subRef}>
              See how well your resume fits one job, and which keywords it is missing
            </p>
          </div>

          <form className="tool light" onSubmit={handleAnalyze} noValidate>
            <div className="fields">
              <div className="field">
                <div className="field-head">
                  <label htmlFor="job">Job description</label>
                </div>
                <textarea
                  id="job"
                  ref={jobRef}
                  value={jobDescription}
                  onChange={(event) => {
                    setJobDescription(event.target.value);
                    clearProblem();
                  }}
                  aria-invalid={wrongField === "job"}
                  aria-describedby={wrongField === "job" ? "form-note" : undefined}
                  placeholder="Paste the job description"
                />
              </div>
              <div className="field">
                <div className="field-head">
                  <label htmlFor="resume">Your resume</label>
                  <button className="btn btn-quiet" type="button" onClick={() => fileRef.current?.click()}>
                    <Upload size={18} strokeWidth={1.5} aria-hidden="true" />
                    Upload PDF
                  </button>
                  <input
                    id="resume-upload"
                    ref={fileRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFile}
                    aria-label="Upload resume as PDF"
                    hidden
                  />
                </div>
                <textarea
                  id="resume"
                  ref={resumeRef}
                  value={resume}
                  onChange={(event) => {
                    setResume(event.target.value);
                    clearProblem();
                  }}
                  aria-invalid={wrongField === "resume"}
                  aria-describedby={wrongField === "resume" ? "form-note" : undefined}
                  placeholder="Paste your resume or list your skills"
                />
                <p className="file" role="status" hidden={!fileNote}>
                  {fileNote}
                </p>
              </div>
            </div>
            <div className="foot">
              <p id="form-note" className={problem ? "err" : undefined} role={problem ? "alert" : undefined}>
                {problem || PRIVACY_NOTE}
              </p>
              <button className="btn btn-main" type="submit">
                Check my resume
              </button>
            </div>
          </form>
          </div>
          <HomeSections onStart={handleStart} />
        </div>

        <div className="score on-wait" role="status">
          {isAnalyzing && <p className="wait">Comparing your resume with the job</p>}
        </div>

        {results && <AnalysisResults data={results} shownScore={shownScore} onEdit={handleEdit} />}
      </main>
    </div>
  );
};

export default Index;
