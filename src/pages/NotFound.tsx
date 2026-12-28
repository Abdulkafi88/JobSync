import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";
import { Stack } from "@/components/Stack";
import "./Index.css";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="jobsync">
      <header>
        <Logo />
      </header>
      <main className="lost">
        <h1>This page is not in the pile</h1>
        <p>The address may be mistyped, or the page may have moved</p>
        <Link to="/" className="btn btn-main">
          Check my resume
        </Link>
        <Stack sheets={26} lit={0} />
      </main>
    </div>
  );
};

export default NotFound;
