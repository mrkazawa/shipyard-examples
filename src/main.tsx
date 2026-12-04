// Vite + React on Shipyard: `npm run build` (tsc -b && vite build) writes the
// site to dist/, and Shipyard serves those files. No server code runs.
import { createRoot } from "react-dom/client";

function App() {
  return (
    <main>
      <h1>Vite + React on Shipyard</h1>
      <p>A static site: built once, served as files.</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
