import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { MotionConfig } from "motion/react";
import { CommandPalette } from "@/components/CommandPalette";
import { Shell } from "@/components/Shell";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import Capture from "@/pages/Capture";
import Landing from "@/pages/Landing";
import Loom from "@/pages/Loom";
import Memory from "@/pages/Memory";
import Weave from "@/pages/Weave";

const TITLES: Record<string, string> = { "/": "loomis", "/loom": "The Loom", "/capture": "Capture", "/weave": "Synthesis Studio", "/memory": "Memory" };

export default function App() {
  const { pathname } = useLocation();
  const landing = pathname === "/";
  useEffect(() => {
    document.title = landing ? "loomis" : `${TITLES[pathname] ?? "loomis"} · loomis`;
    scrollTo(0, 0);
  }, [pathname, landing]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <Routes>
          <Route index element={<Landing />} />
          <Route element={<Shell />}>
            <Route path="loom" element={<Loom />} />
            <Route path="capture" element={<Capture />} />
            <Route path="weave" element={<Weave />} />
            <Route path="memory" element={<Memory />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <CommandPalette />
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
}
