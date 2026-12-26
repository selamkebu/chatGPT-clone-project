import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// AuthGate replaces App here; it shows App only after you log in
import AuthGate from "./components/AuthGate/AuthGate.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>,
);
