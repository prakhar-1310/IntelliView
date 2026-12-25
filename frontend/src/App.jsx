import { useUser } from "@clerk/clerk-react";
import { Navigate, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage";

import { Toaster } from "react-hot-toast";
import AddProblem from "./pages/AddProblem";
import DashboardPage from "./pages/DashboardPage";
import ProblemPage from "./pages/ProblemPage";
import ProblemsPage from "./pages/ProblemsPage";
import SessionPage from "./pages/SessionPage";
import ContestsPage from "./pages/ContestsPage";
import ResourcesPage from "./pages/ResourcesPage";
import CodeFolioPage from "./pages/CodeFolioPage";
import MockInterviewPage from "./pages/MockInterviewPage";
import AdminSessionsPage from "./pages/AdminSessionsPage";

function App() {
  const { isSignedIn, isLoaded } = useUser();

  // this will get rid of the flickering effect
  if (!isLoaded) return null;

  return (
    <>
      <Routes>
        <Route path="/" element={!isSignedIn ? <HomePage /> : <Navigate to={"/dashboard"} />} />
        <Route path="/dashboard" element={isSignedIn ? <DashboardPage /> : <Navigate to={"/"} />} />

        <Route path="/problems" element={isSignedIn ? <ProblemsPage /> : <Navigate to={"/"} />} />
        <Route path="/contests" element={isSignedIn ? <ContestsPage /> : <Navigate to={"/"} />} />
        <Route path="/resources" element={isSignedIn ? <ResourcesPage /> : <Navigate to={"/"} />} />
        <Route path="/codefolio" element={isSignedIn ? <CodeFolioPage /> : <Navigate to={"/"} />} />
        <Route path="/mock-interview" element={isSignedIn ? <MockInterviewPage /> : <Navigate to={"/"} />} />
        <Route path="/add-problem" element={isSignedIn ? <AddProblem /> : <Navigate to={"/"} />} />
        <Route path="/admin/sessions" element={isSignedIn ? <AdminSessionsPage /> : <Navigate to={"/"} />} />

        <Route path="/problem/:id" element={isSignedIn ? <ProblemPage /> : <Navigate to={"/"} />} />
        <Route path="/session/:id" element={isSignedIn ? <SessionPage /> : <Navigate to={"/"} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Toaster containerStyle={{ top: 88 }} toastOptions={{ duration: 3000 }} />
    </>
  );
}

export default App;

