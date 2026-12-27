"use client";

import { useActionState, useState } from "react";
import { Headphones, ShieldAlert, Timer } from "lucide-react";
import { confirmExamStartAction } from "@/server/actions/exam";
import type { StudentAttemptView } from "@/lib/exam-types";
import { Button } from "@/components/ui/button";

export function ExamRulesScreen({ attempt }: { attempt: StudentAttemptView }) {
  const [state, action, pending] = useActionState(confirmExamStartAction, {});
  const [audioOk, setAudioOk] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const needsAudioTest = attempt.questions.some((q) => q.audioId) || attempt.mode === "simulation";
  const isSim = attempt.mode === "simulation";

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-background px-4 py-10 sm:items-center">
      <div className="bg-mesh pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <section className="relative w-full max-w-xl space-y-6 rounded-[var(--radius-lg)] border border-border bg-card p-6 shadow-[var(--shadow-lift)] sm:p-8">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <ShieldAlert className="h-4 w-4" aria-hidden />
            Aturan sesi
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {isSim ? "Simulasi terkunci" : "Latihan terkunci"}
          </h1>
          <p className="text-muted-foreground">{attempt.packageTitle}</p>
        </div>

        <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <li className="rounded-xl border border-border bg-background/80 p-3">
            <strong className="text-foreground">Hanya keluar lewat Kirim.</strong> Navigasi situs, tombol kembali, dan
            keluar akun dinonaktifkan selama sesi.
          </li>
          <li className="rounded-xl border border-border bg-background/80 p-3">
            <strong className="text-foreground">Jangan pindah tab / keluar layar penuh.</strong> Pelanggaran dicatat
            {isSim
              ? ` dan simulasi dapat dikirim otomatis setelah ${attempt.violationLimit || "beberapa"} kali.`
              : ". Pada latihan hanya peringatan."}
          </li>
          {isSim ? (
            <li className="rounded-xl border border-border bg-background/80 p-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Timer className="h-4 w-4 text-primary" aria-hidden />
                Timer server
              </span>
              {" — "}
              hitungan waktu dimulai setelah Anda menekan Mulai. Menutup browser tidak menghentikan timer.
            </li>
          ) : (
            <li className="rounded-xl border border-border bg-background/80 p-3">
              Mode latihan tanpa batas waktu. Gunakan tombol selesai untuk mengakhiri.
            </li>
          )}
          <li className="rounded-xl border border-border bg-background/80 p-3">
            Satu perangkat per sesi. Melanjutkan di perangkat lain ditolak.
          </li>
          {attempt.config.shuffleQuestions ? (
            <li className="rounded-xl border border-border bg-background/80 p-3">
              <strong className="text-foreground">Soal diacak saat mulai.</strong>{" "}
              {attempt.questions.some((question) => question.section === "reading")
              && attempt.questions.some((question) => question.section === "listening")
                ? "Nomor 1–20 tetap membaca, 21–40 tetap mendengar."
                : "Urutan diacak di dalam bagian yang sama."}
            </li>
          ) : null}
        </ul>

        {needsAudioTest ? (
          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary-soft/40 p-4">
            <p className="inline-flex items-center gap-2 text-sm font-semibold">
              <Headphones className="h-4 w-4 text-primary" aria-hidden />
              Uji audio (opsional)
            </p>
            <p className="text-sm text-muted-foreground">
              Pastikan suara terdengar. Pada soal mendengar, putar audio hanya dari tombol di soal.
            </p>
            <button
              type="button"
              className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
              onClick={() => {
                try {
                  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                  const ctx = new Ctx();
                  const osc = ctx.createOscillator();
                  const gain = ctx.createGain();
                  gain.gain.value = 0.08;
                  osc.connect(gain);
                  gain.connect(ctx.destination);
                  osc.start();
                  window.setTimeout(() => {
                    osc.stop();
                    void ctx.close();
                  }, 220);
                  setAudioOk(true);
                } catch {
                  setAudioOk(true);
                }
              }}
            >
              {audioOk ? "Audio OK — ketuk lagi untuk uji ulang" : "Putar bunyi uji"}
            </button>
          </div>
        ) : null}

        <label className="flex items-start gap-3 rounded-xl border border-border p-4 text-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[var(--primary)]"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          <span>
            Saya memahami aturan di atas dan siap mengerjakan. Saya tidak akan keluar dari sesi kecuali dengan tombol
            kirim/selesai.
          </span>
        </label>

        {state.message ? (
          <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {state.message}
          </p>
        ) : null}

        <form action={action} className="space-y-3">
          <input type="hidden" name="attemptId" value={attempt.id} />
          <Button type="submit" size="lg" className="w-full" disabled={pending || !confirmed}>
            {pending ? "Memulai…" : isSim ? "Mulai simulasi" : "Mulai latihan"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Setelah mulai, layar akan mencoba mode layar penuh (jika didukung perangkat).
          </p>
        </form>
      </section>
    </div>
  );
}
