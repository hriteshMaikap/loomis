import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// The splash is in index.html so it shows before this file loads. It leaves once the
// mark has actually finished drawing and the font is ready, or after 5s regardless.
const splash = document.getElementById("splash");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const drawn = Promise.all([...(splash?.querySelectorAll(".draw") ?? [])].flatMap((el) => el.getAnimations()).map((a) => a.finished)).then(() => wait(350));
void Promise.race([Promise.allSettled([document.fonts.ready, drawn]), wait(5000)]).then(async () => {
  splash?.classList.add("done");
  await wait(450);
  splash?.remove();
});
