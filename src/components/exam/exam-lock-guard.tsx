"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { recordViolationAction } from "@/server/actions/exam";
import type { StudentAttemptView } from "@/lib/exam-types";
import { Button } from "@/components/ui/button";

/**
 * Client-side exam lock: fullscreen request, beforeunload, history trap,
 * visibility/fullscreen violation logging, and warning UI.
 */
export function ExamLockGuard({
  attempt,
  children,
}: {
  attempt: StudentAttemptView;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [warning, setWarning] = useState<string | null>(null);
  const [violationCount, setViolationCount] = useState(attempt.violationCount);
  const loggingRef = useRef(false);
  const attemptId = attempt.id;
  const isSim = attempt.mode === "simulation";
  const limit = attempt.violationLimit;

  const logViolation = useCallback(
    async (type: "tab_hidden" | "leave_fullscreen" | "nav_block", detail?: string) => {
      if (loggingRef.current) return;
      loggingRef.current = true;
      try {
        const result = await recordViolationAction({ attemptId, type, detail });
        if (result.ok && typeof result.violationCount === "number") {
          setViolationCount(result.violationCount);
          if (isSim && limit > 0) {
            setWarning(
              `Peringatan pelanggaran (${result.violationCount}/${limit}). Jangan pindah tab atau keluar layar penuh.`,
            );
          } else {
            setWarning("Peringatan: tetap di halaman ujian. Pelanggaran dicatat.");
          }
          if (result.autoSubmitted) {
            setWarning("Batas pelanggaran tercapai. Sesi dikirim otomatis…");
            router.replace(`/results/${attemptId}`);
            router.refresh();
          }
        } else if (result.message) {
          setWarning(result.message);
        }
      } finally {
        loggingRef.current = false;
      }
    },
    [attemptId, isSim, limit, router],
  );

  // Fullscreen best-effort
  useEffect(() => {
    const root = document.documentElement;
    const req = root.requestFullscreen?.bind(root);
    if (req) {
      void req().catch(() => {
        /* iOS Safari etc. — full-viewport CSS is the fallback */
      });
    }
    return () => {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => undefined);
      }
    };
  }, []);

  // beforeunload
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // History trap (back button)
  useEffect(() => {
    const lockUrl = `/exam/${attemptId}`;
    window.history.pushState({ examLock: true }, "", lockUrl);
    const onPop = () => {
      window.history.pushState({ examLock: true }, "", lockUrl);
      void logViolation("nav_block", "browser_back");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [attemptId, logViolation]);

  // Tab visibility
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        void logViolation("tab_hidden");
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [logViolation]);

  // Leave fullscreen
  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) {
        void logViolation("leave_fullscreen");
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [logViolation]);

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-background">
      {warning ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/40 bg-warning/15 px-4 py-2.5 text-sm"
        >
          <p className="font-medium text-warning">{warning}</p>
          <div className="flex items-center gap-2">
            {isSim && limit > 0 ? (
              <span className="text-xs tabular-nums text-muted-foreground">
                {violationCount}/{limit}
              </span>
            ) : null}
            <Button type="button" size="sm" variant="outline" onClick={() => setWarning(null)}>
              Mengerti
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                void document.documentElement.requestFullscreen?.().catch(() => undefined);
                setWarning(null);
              }}
            >
              Layar penuh
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
