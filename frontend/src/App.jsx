import React, { useState } from "react";
import LandingPage    from "./pages/LandingPage";
import LabPage        from "./pages/LabPage";
import LivePage       from "./pages/LivePage";
import ReportsPage    from "./pages/ReportsPage";
import ApiDocsPage    from "./pages/ApiDocsPage";
import Navbar         from "./components/Navbar";

export default function App() {
  const [page, setPage] = useState("landing");
  const [reports, setReports] = useState([]);

  const addReport = (report) => {
    setReports(prev => [{ ...report, id: Date.now(), date: new Date().toISOString() }, ...prev]);
  };

  return (
    <div className="min-h-screen bg-[#020817] text-white font-sans">
      <Navbar page={page} setPage={setPage} />
      <main>
        {page === "landing"  && <LandingPage  setPage={setPage} />}
        {page === "lab"      && <LabPage      addReport={addReport} />}
        {page === "live"     && <LivePage />}
        {page === "reports"  && <ReportsPage  reports={reports} />}
        {page === "api"      && <ApiDocsPage />}
      </main>
    </div>
  );
}
