// Vite + React on Shipyard: `npm run build` (tsc -b && vite build) writes the
// site to dist/, and Shipyard serves those files. No server code runs.
import { createRoot } from "react-dom/client";

// A build-time variable: set VITE_GREETING in the project's Variables, then
// Redeploy. Vite writes its value into the JavaScript while it builds, so a
// Restart is not enough, and every visitor can read it: never a secret.
const greeting = import.meta.env.VITE_GREETING ?? "Hello from Vite + React.";

function App() {
  return (
    <main>
      <h1>Vite + React on Shipyard</h1>
      <p>{greeting}</p>
      <p>A static site: built once, served as files.</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
