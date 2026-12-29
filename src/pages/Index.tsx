import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Info, Lock, Upload } from "lucide-react";
import { AnalysisData, AnalysisResults } from "@/components/AnalysisResults";
import { InfoModal } from "@/components/InfoModal";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { readPdf } from "@/lib/readPdf";
import "./Index.css";

type SyncSceneMode = "input" | "wait" | "results";

const FAILED = "The check did not finish. Your texts are still here, so you can try again.";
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
      throw new Error("Could not reach JobSync. Check your connection and try again.");
    }
    const body = await response.json().catch(() => null);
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
  const [fileNote, setFileNote] = useState("");
  const [shownScore, setShownScore] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);

  const jobRef = useRef<HTMLTextAreaElement>(null);
  const resumeRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { hash } = useLocation();
  const navigate = useNavigate();
  const view: SyncSceneMode = isAnalyzing ? "wait" : hash === RESULTS_HASH && results ? "results" : "input";

  useEffect(() => {
    if (view !== "results" || !results) return;
    const end = results.matchScore;
    if (reducedMotion()) {
      setShownScore(end);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 850));
      setShownScore(Math.round(end * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [view, results]);

  const previousView = useRef<SyncSceneMode>(view);
  useEffect(() => {
    if (previousView.current === view) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (view === "results") document.getElementById("score-label")?.focus({ preventScroll: true });
    if (view === "input") resumeRef.current?.focus({ preventScroll: true });
    previousView.current = view;
  }, [view]);

  const clearProblem = () => {
    setProblem("");
    setWrongField(null);
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") return setFileNote("Choose a PDF file.");

    setFileNote(`Reading ${file.name}...`);
    try {
      const text = await readPdf(file);
      if (!text) return setFileNote("No text found in this PDF. Paste the text instead.");
      setResume(text);
      clearProblem();
      setFileNote(`${file.name} loaded.`);
    } catch (error) {
      console.error("Error processing PDF:", error);
      setFileNote("This PDF could not be read. Paste the text instead.");
    }
  };

  const handleAnalyze = async (event: FormEvent) => {
    event.preventDefault();
    if (isAnalyzing) return;

    if (!jobDescription.trim() || !resume.trim()) {
      setProblem("Add both the job description and your resume.");
      const field = jobDescription.trim() ? "resume" : "job";
      setWrongField(field);
      (field === "job" ? jobRef : resumeRef).current?.focus();
      return;
    }
    if (jobDescription.length > MAX_JOB) {
      setProblem(`Job description exceeds ${MAX_JOB.toLocaleString("en-US")} characters.`);
      setWrongField("job");
      jobRef.current?.focus();
      return;
    }
    if (resume.length > MAX_RESUME) {
      setProblem(`Resume exceeds ${MAX_RESUME.toLocaleString("en-US")} characters.`);
      setWrongField("resume");
      resumeRef.current?.focus();
      return;
    }

    clearProblem();
    setIsAnalyzing(true);
    try {
      const [data] = await Promise.all([requestAnalysis(jobDescription, resume), pause(reducedMotion() ? 0 : 900)]);
      setShownScore(0);
      setResults(data);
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

  return (
    <div className="jobsync-app" data-view={view} id="top">
      <header className="app-header">
        <div className="app-wrap header-row">
          <Logo />
          <div className="header-actions">
            <button type="button" className="btn-ghost-nav" onClick={() => setInfoOpen(true)}>
              <Info size={14} aria-hidden="true" />
              How it works
            </button>
            {view === "results" && (
              <button type="button" className="btn-nav-light" onClick={handleEdit}>
                Edit texts
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        {view === "input" && (
          <div className="app-wrap hero-split">
            <section className="hero-left">
              <h1>
                Match your resume <span>in seconds.</span>
              </h1>
              <p className="hero-lead">
                Paste a job posting and your resume to see your weighted score, missing keywords,
                and honest edits before you apply.
              </p>
              <div className="hero-meta">
                <span>No account needed</span>
                <span className="dot" aria-hidden="true" />
                <span>PDF or plain text</span>
                <span className="dot" aria-hidden="true" />
                <span>3 / 2 / 1 weighted score</span>
              </div>
            </section>

            <form className="glass-workbench" onSubmit={handleAnalyze} noValidate>
              <div className="wb-field">
                <div className="wb-bar">
                  <label htmlFor="job">Job description</label>
                  <span className={`wb-count${jobDescription.length > MAX_JOB ? " is-over" : ""}`}>
                    {jobDescription.length.toLocaleString("en-US")} / {MAX_JOB.toLocaleString("en-US")}
                  </span>
                </div>
                <textarea
                  id="job"
                  ref={jobRef}
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    clearProblem();
                  }}
                  aria-invalid={wrongField === "job"}
                  aria-describedby={wrongField === "job" ? "form-note" : undefined}
                  placeholder="Paste the job posting here..."
                />
              </div>

              <div className="wb-field">
                <div className="wb-bar">
                  <label htmlFor="resume">Your resume</label>
                  <div className="wb-bar-right">
                    <span className={`wb-count${resume.length > MAX_RESUME ? " is-over" : ""}`}>
                      {resume.length.toLocaleString("en-US")} / {MAX_RESUME.toLocaleString("en-US")}
                    </span>
                    <button
                      type="button"
                      className="btn-upload"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Upload size={12} strokeWidth={2.2} aria-hidden="true" />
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
                </div>
                <textarea
                  id="resume"
                  ref={resumeRef}
                  value={resume}
                  onChange={(e) => {
                    setResume(e.target.value);
                    clearProblem();
                  }}
                  aria-invalid={wrongField === "resume"}
                  aria-describedby={wrongField === "resume" ? "form-note" : undefined}
                  placeholder="Paste your resume text or upload a selectable PDF..."
                />
                {fileNote && (
                  <p className="wb-file" role="status">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>{fileNote}</span>
                  </p>
                )}
              </div>

              <button type="submit" className="btn-analyze">
                Check my resume
                <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>

              <p
                id="form-note"
                className={`wb-note${problem ? " is-error" : ""}`}
                role={problem ? "alert" : undefined}
              >
                {problem ? (
                  <>
                    <AlertCircle size={13} aria-hidden="true" />
                    <span>{problem}</span>
                  </>
                ) : (
                  <>
                    <Lock size={12} aria-hidden="true" />
                    <span>
                      Sent to Groq for analysis · Not saved.{" "}
                      <button type="button" className="inline-link" onClick={() => setInfoOpen(true)}>
                        Details
                      </button>
                    </span>
                  </>
                )}
              </p>
            </form>
          </div>
        )}

        {view === "wait" && (
          <div className="center-stage" role="status">
            <div className="wait-glass">
              <div className="spin" aria-hidden="true" />
              <h2>Comparing your resume with the job</h2>
              <p>Matching stated requirements and weighting your score…</p>
            </div>
          </div>
        )}

        {view === "results" && results && (
          <AnalysisResults data={results} shownScore={shownScore} onEdit={handleEdit} />
        )}
      </main>

      <footer className="app-footer">
        <div className="app-wrap footer-row">
          <span>JobSync — Resume Match Analyzer</span>
          <button type="button" className="inline-link" onClick={() => setInfoOpen(true)}>
            Scoring, Privacy &amp; Limits
          </button>
        </div>
      </footer>

      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  );
};

export default Index;
