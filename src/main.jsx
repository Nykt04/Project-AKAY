import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { AkayApp } from "./ui/guest/AkayApp.tsx";

const StyleguidePage = lazy(() => import("./ui/styleguide/StyleguidePage.tsx"));
const FloorPlanEditor = lazy(() => import("./ui/editor/FloorPlanEditor.tsx"));
const LegacyShell = lazy(() => import("./ui/LegacyShell.tsx"));

const view = new URLSearchParams(window.location.search).get("view")?.toLowerCase();

function RootRouter() {
  if (view === "styleguide") {
    return (
      <Suspense fallback={<div style={{ padding: 24, fontFamily: "system-ui" }}>Loading design system…</div>}>
        <StyleguidePage />
      </Suspense>
    );
  }
  if (view === "editor" || view === "studio") {
    return (
      <Suspense fallback={<div style={{ padding: 24, fontFamily: "system-ui" }}>Loading floor plan editor…</div>}>
        <FloorPlanEditor />
      </Suspense>
    );
  }
  if (view === "research") {
    return (
      <Suspense fallback={<div style={{ padding: 24, fontFamily: "system-ui" }}>Loading research workspace…</div>}>
        <LegacyShell />
      </Suspense>
    );
  }
  return <AkayApp />;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>,
);
