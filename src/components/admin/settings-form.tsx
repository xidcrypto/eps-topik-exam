"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { resetSettingsAction, saveSettingsAction, type SettingsActionState } from "@/server/actions/settings";
import { settingsGroups, type AppSettings, type SettingsGroup } from "@/lib/settings/schema";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import { useFormConfirm } from "@/components/ui/form-confirm";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const tabs: Array<{ id: SettingsGroup; label: string }> = [
  { id: "general", label: "Umum" },
  { id: "appearance", label: "Tampilan" },
  { id: "seo", label: "SEO" },
  { id: "exam", label: "Ujian" },
  { id: "accounts", label: "Akun & masuk" },
  { id: "content", label: "Konten" },
  { id: "maintenance", label: "Pemeliharaan" },
  { id: "visitors", label: "Pengunjung" },
];

const initialState: SettingsActionState = {};

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function isSettingsTab(value: string | null): value is SettingsGroup {
  return settingsGroups.includes(value as SettingsGroup);
}

export function SettingsForm({ initial }: { initial: AppSettings }) {
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const tab: SettingsGroup = isSettingsTab(requested) ? requested : "general";
  const [draft, setDraft] = useState<AppSettings>(initial);
  const [saveState, saveAction, savePending] = useActionState(saveSettingsAction, initialState);
  const reduceMotion = useReducedMotion();
  const resetConfirm = useFormConfirm();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const [resetState, resetAction, resetPending] = useActionState(resetSettingsAction, initialState);

  const payload = useMemo(() => JSON.stringify(draft[tab]), [draft, tab]);

  const setGroup = <G extends SettingsGroup>(group: G, patch: Partial<AppSettings[G]>) => {
    setDraft((prev) => ({
      ...prev,
      [group]: { ...prev[group], ...patch },
    }));
  };

  return (
    <div className="space-y-6">
      <UnsavedGuard dirty={dirty} />
      {resetConfirm.dialog}
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.id}
            href={`/admin/settings?tab=${item.id}`}
            scroll={false}
            prefetch
            aria-current={tab === item.id ? "page" : undefined}
            className={cn(
              "relative isolate inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium",
              tab === item.id
                ? reduceMotion
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-transparent text-primary-foreground"
                : "border-border bg-card hover:bg-muted",
            )}
          >
            {tab === item.id && !reduceMotion ? (
              <motion.span
                layoutId="settings-tab"
                className="absolute inset-0 rounded-lg bg-primary"
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              />
            ) : null}
            <span className="relative z-10">{item.label}</span>
          </Link>
        ))}
      </div>

      {(saveState.message || resetState.message) && (
        <p
          role="status"
          className={cn(
            "rounded-lg border p-3 text-sm",
            saveState.ok || resetState.ok ? "border-success/40 bg-success/10" : "border-border bg-muted/40",
          )}
        >
          {saveState.message || resetState.message}
        </p>
      )}

      <div className="surface-card space-y-5 p-5 sm:p-6">
        {tab === "general" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nama situs">
              <Input
                value={draft.general.siteName}
                onChange={(e) => setGroup("general", { siteName: e.target.value })}
                maxLength={120}
              />
            </Field>
            <Field label="Zona waktu">
              <Input
                value={draft.general.timezone}
                onChange={(e) => setGroup("general", { timezone: e.target.value })}
                maxLength={64}
              />
            </Field>
            <Field label="Tagline">
              <Input
                value={draft.general.tagline}
                onChange={(e) => setGroup("general", { tagline: e.target.value })}
                maxLength={200}
              />
            </Field>
            <Field label="Email kontak">
              <Input
                type="email"
                value={draft.general.contactEmail}
                onChange={(e) => setGroup("general", { contactEmail: e.target.value })}
              />
            </Field>
            <Field label="Telepon kontak">
              <Input
                value={draft.general.contactPhone}
                onChange={(e) => setGroup("general", { contactPhone: e.target.value })}
                maxLength={40}
              />
            </Field>
            <Field label="ID media logo (UUID, opsional)">
              <Input
                value={draft.general.logoMediaId ?? ""}
                onChange={(e) => setGroup("general", { logoMediaId: e.target.value || null })}
              />
            </Field>
            <Field label="ID media favicon (UUID, opsional)">
              <Input
                value={draft.general.faviconMediaId ?? ""}
                onChange={(e) => setGroup("general", { faviconMediaId: e.target.value || null })}
              />
            </Field>
            <Field label="Teks footer">
              <TextArea
                value={draft.general.footerText}
                onChange={(e) => setGroup("general", { footerText: e.target.value })}
                maxLength={500}
              />
            </Field>
            <Field label="Disclaimer">
              <TextArea
                value={draft.general.disclaimer}
                onChange={(e) => setGroup("general", { disclaimer: e.target.value })}
                maxLength={500}
              />
            </Field>
          </div>
        ) : null}

        {tab === "appearance" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Warna utama (#RRGGBB)">
              <Input
                value={draft.appearance.primaryColor}
                onChange={(e) => setGroup("appearance", { primaryColor: e.target.value })}
              />
            </Field>
            <Field label="Tema bawaan" hint="Untuk pengunjung yang belum memilih. Tema gelap di header hanya berlaku di browser itu.">
              <Select
                value={draft.appearance.defaultTheme}
                onChange={(e) =>
                  setGroup("appearance", {
                    defaultTheme: e.target.value === "dark" ? "dark" : "light",
                  })
                }
              >
                <option value="light">Terang</option>
                <option value="dark">Gelap</option>
              </Select>
            </Field>
            <Field label="Eyebrow beranda">
              <Input
                value={draft.appearance.landingEyebrow}
                onChange={(e) => setGroup("appearance", { landingEyebrow: e.target.value })}
              />
            </Field>
            <Field label="Judul beranda">
              <Input
                value={draft.appearance.landingTitle}
                onChange={(e) => setGroup("appearance", { landingTitle: e.target.value })}
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="Subjudul beranda">
                <TextArea
                  value={draft.appearance.landingSubtitle}
                  onChange={(e) => setGroup("appearance", { landingSubtitle: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Tampilkan fitur">
              <Select
                value={draft.appearance.showFeatures ? "1" : "0"}
                onChange={(e) => setGroup("appearance", { showFeatures: e.target.value === "1" })}
              >
                <option value="1">Ya</option>
                <option value="0">Tidak</option>
              </Select>
            </Field>
            <Field label="Tampilkan format ujian">
              <Select
                value={draft.appearance.showExamFormat ? "1" : "0"}
                onChange={(e) => setGroup("appearance", { showExamFormat: e.target.value === "1" })}
              >
                <option value="1">Ya</option>
                <option value="0">Tidak</option>
              </Select>
            </Field>
          </div>
        ) : null}

        {tab === "seo" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Judul SEO">
              <Input value={draft.seo.title} onChange={(e) => setGroup("seo", { title: e.target.value })} />
            </Field>
            <Field label="Indeks mesin pencari">
              <Select
                value={draft.seo.indexingEnabled ? "1" : "0"}
                onChange={(e) => setGroup("seo", { indexingEnabled: e.target.value === "1" })}
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Deskripsi SEO">
                <TextArea
                  value={draft.seo.description}
                  onChange={(e) => setGroup("seo", { description: e.target.value })}
                />
              </Field>
            </div>
            <Field label="ID media Open Graph (UUID)">
              <Input
                value={draft.seo.ogImageMediaId ?? ""}
                onChange={(e) => setGroup("seo", { ogImageMediaId: e.target.value || null })}
              />
            </Field>
          </div>
        ) : null}

        {tab === "exam" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Durasi membaca (mnt)">
              <Input
                type="number"
                min={1}
                max={180}
                value={draft.exam.defaultReadingMinutes}
                onChange={(e) => setGroup("exam", { defaultReadingMinutes: Number(e.target.value) })}
              />
            </Field>
            <Field label="Durasi mendengar (mnt)">
              <Input
                type="number"
                min={1}
                max={180}
                value={draft.exam.defaultListeningMinutes}
                onChange={(e) => setGroup("exam", { defaultListeningMinutes: Number(e.target.value) })}
              />
            </Field>
            <Field label="Jumlah soal membaca bawaan">
              <Input
                type="number"
                min={1}
                max={100}
                value={draft.exam.defaultReadingQuestions}
                onChange={(e) => setGroup("exam", { defaultReadingQuestions: Number(e.target.value) })}
              />
            </Field>
            <Field label="Jumlah soal mendengar bawaan">
              <Input
                type="number"
                min={1}
                max={100}
                value={draft.exam.defaultListeningQuestions}
                onChange={(e) => setGroup("exam", { defaultListeningQuestions: Number(e.target.value) })}
              />
            </Field>
            <Field label="Urutan bagian">
              <Select
                value={draft.exam.sectionOrder.join(",")}
                onChange={(e) =>
                  setGroup("exam", {
                    sectionOrder: e.target.value.split(",") as Array<"reading" | "listening">,
                  })
                }
              >
                <option value="reading,listening">Membaca → Mendengar</option>
                <option value="listening,reading">Mendengar → Membaca</option>
                <option value="reading">Hanya membaca</option>
                <option value="listening">Hanya mendengar</option>
              </Select>
            </Field>
            <Field label="Poin per soal">
              <Input
                type="number"
                step="0.5"
                min={0.5}
                max={50}
                value={draft.exam.pointsPerQuestion}
                onChange={(e) => setGroup("exam", { pointsPerQuestion: Number(e.target.value) })}
              />
            </Field>
            <Field label="Nilai lulus bawaan">
              <Input
                type="number"
                min={0}
                max={1000}
                value={draft.exam.passingScoreDefault}
                onChange={(e) =>
                  setGroup("exam", {
                    passingScoreDefault: Number(e.target.value),
                    passingScoreBySector: {
                      ...draft.exam.passingScoreBySector,
                      default: Number(e.target.value),
                    },
                  })
                }
              />
            </Field>
            <Field label="Batas putar audio">
              <Input
                type="number"
                min={1}
                max={20}
                value={draft.exam.maxAudioPlays}
                onChange={(e) => setGroup("exam", { maxAudioPlays: Number(e.target.value) })}
              />
            </Field>
            <Field label="Maks percobaan per paket (0 = tak terbatas)">
              <Input
                type="number"
                min={0}
                max={100}
                value={draft.exam.maxAttemptsPerPackage}
                onChange={(e) => setGroup("exam", { maxAttemptsPerPackage: Number(e.target.value) })}
              />
            </Field>
            <Field label="Acak soal">
              <Select
                value={draft.exam.shuffleQuestions ? "1" : "0"}
                onChange={(e) => setGroup("exam", { shuffleQuestions: e.target.value === "1" })}
              >
                <option value="0">Tidak</option>
                <option value="1">Ya</option>
              </Select>
            </Field>
            <Field label="Acak opsi">
              <Select
                value={draft.exam.shuffleOptions ? "1" : "0"}
                onChange={(e) => setGroup("exam", { shuffleOptions: e.target.value === "1" })}
              >
                <option value="0">Tidak</option>
                <option value="1">Ya</option>
              </Select>
            </Field>
            <Field label="Kapan pembahasan ditampilkan">
              <Select
                value={draft.exam.explanationMode}
                onChange={(e) =>
                  setGroup("exam", {
                    explanationMode: e.target.value as "practice_locked" | "after_submit" | "never",
                  })
                }
              >
                <option value="practice_locked">Latihan: setelah dikunci</option>
                <option value="after_submit">Setelah kirim saja</option>
                <option value="never">Tidak pernah</option>
              </Select>
            </Field>
            <Field label="Kunci ujian (simulasi)">
              <Select
                value={draft.exam.lockSimulation ? "1" : "0"}
                onChange={(e) => setGroup("exam", { lockSimulation: e.target.value === "1" })}
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </Select>
            </Field>
            <Field label="Kunci ujian (latihan)">
              <Select
                value={draft.exam.lockPractice ? "1" : "0"}
                onChange={(e) => setGroup("exam", { lockPractice: e.target.value === "1" })}
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </Select>
            </Field>
            <Field label="Batas pelanggaran simulasi (0 = hanya catat)">
              <Input
                type="number"
                min={0}
                max={50}
                value={draft.exam.violationLimit}
                onChange={(e) => setGroup("exam", { violationLimit: Number(e.target.value) })}
              />
            </Field>
            <p className="md:col-span-2 text-sm text-muted-foreground">
              Perubahan ujian tidak mengubah percobaan yang sudah dimulai (config dibekukan saat mulai). Kunci ujian
              memblokir navigasi keluar, mencatat pindah tab/fullscreen, dan (simulasi) dapat auto-kirim setelah batas
              pelanggaran.
            </p>
          </div>
        ) : null}

        {tab === "accounts" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Judul halaman masuk">
              <Input
                value={draft.accounts.loginTitle}
                onChange={(e) => setGroup("accounts", { loginTitle: e.target.value })}
              />
            </Field>
            <Field label="Subjudul halaman masuk">
              <Input
                value={draft.accounts.loginSubtitle}
                onChange={(e) => setGroup("accounts", { loginSubtitle: e.target.value })}
              />
            </Field>
            <Field label="Pendaftaran terbuka">
              <Select
                value={draft.accounts.registrationOpen ? "1" : "0"}
                onChange={(e) => setGroup("accounts", { registrationOpen: e.target.value === "1" })}
              >
                <option value="1">Ya</option>
                <option value="0">Tidak</option>
              </Select>
            </Field>
            <Field label="Persetujuan admin untuk akun baru">
              <Select
                value={draft.accounts.requireAdminApproval ? "1" : "0"}
                onChange={(e) => setGroup("accounts", { requireAdminApproval: e.target.value === "1" })}
              >
                <option value="0">Tidak</option>
                <option value="1">Ya</option>
              </Select>
            </Field>
            <Field label="Umur sesi (hari)">
              <Input
                type="number"
                min={1}
                max={90}
                value={draft.accounts.sessionLifetimeDays}
                onChange={(e) => setGroup("accounts", { sessionLifetimeDays: Number(e.target.value) })}
              />
            </Field>
            <Field label="Batas login per email / jendela">
              <Input
                type="number"
                min={3}
                max={100}
                value={draft.accounts.loginRateLimitPerEmail}
                onChange={(e) => setGroup("accounts", { loginRateLimitPerEmail: Number(e.target.value) })}
              />
            </Field>
            <Field label="Jendela rate limit (menit)">
              <Input
                type="number"
                min={1}
                max={120}
                value={draft.accounts.loginRateLimitWindowMinutes}
                onChange={(e) =>
                  setGroup("accounts", { loginRateLimitWindowMinutes: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Batas daftar per email">
              <Input
                type="number"
                min={1}
                max={50}
                value={draft.accounts.registerRateLimitPerEmail}
                onChange={(e) =>
                  setGroup("accounts", { registerRateLimitPerEmail: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Batas auth global / menit">
              <Input
                type="number"
                min={10}
                max={1000}
                value={draft.accounts.globalAuthRateLimitPerMinute}
                onChange={(e) =>
                  setGroup("accounts", { globalAuthRateLimitPerMinute: Number(e.target.value) })
                }
              />
            </Field>
            <p className="md:col-span-2 text-sm text-muted-foreground">
              Rahasia (.env) tidak ditampilkan di panel ini.
            </p>
          </div>
        ) : null}

        {tab === "content" ? (
          <div className="grid gap-4">
            <Field label="Judul privasi">
              <Input
                value={draft.content.privacyTitle}
                onChange={(e) => setGroup("content", { privacyTitle: e.target.value })}
              />
            </Field>
            <Field label="Isi privasi (teks polos)">
              <TextArea
                value={draft.content.privacyBody}
                onChange={(e) => setGroup("content", { privacyBody: e.target.value })}
                className="min-h-40"
              />
            </Field>
            <Field label="Judul syarat">
              <Input
                value={draft.content.termsTitle}
                onChange={(e) => setGroup("content", { termsTitle: e.target.value })}
              />
            </Field>
            <Field label="Isi syarat (teks polos)">
              <TextArea
                value={draft.content.termsBody}
                onChange={(e) => setGroup("content", { termsBody: e.target.value })}
                className="min-h-32"
              />
            </Field>
            <Field label="Judul FAQ">
              <Input
                value={draft.content.faqTitle}
                onChange={(e) => setGroup("content", { faqTitle: e.target.value })}
              />
            </Field>
            <Field label="Isi FAQ (teks polos)">
              <TextArea
                value={draft.content.faqBody}
                onChange={(e) => setGroup("content", { faqBody: e.target.value })}
                className="min-h-32"
              />
            </Field>
            <Field label="Pengumuman (teks polos)">
              <TextArea
                value={draft.content.announcementsMarkdown}
                onChange={(e) => setGroup("content", { announcementsMarkdown: e.target.value })}
              />
            </Field>
          </div>
        ) : null}

        {tab === "maintenance" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Mode pemeliharaan">
              <Select
                value={draft.maintenance.enabled ? "1" : "0"}
                onChange={(e) => setGroup("maintenance", { enabled: e.target.value === "1" })}
              >
                <option value="0">Nonaktif</option>
                <option value="1">Aktif</option>
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Pesan pemeliharaan">
                <TextArea
                  value={draft.maintenance.message}
                  onChange={(e) => setGroup("maintenance", { message: e.target.value })}
                />
              </Field>
            </div>
            <p className="md:col-span-2 text-sm text-muted-foreground">
              Admin tetap dapat masuk di /login dan mengelola /admin saat mode aktif.
            </p>
          </div>
        ) : null}

        {tab === "visitors" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Pelacakan pengunjung">
              <Select
                value={draft.visitors.trackingEnabled ? "1" : "0"}
                onChange={(e) => setGroup("visitors", { trackingEnabled: e.target.value === "1" })}
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </Select>
            </Field>
            <Field label="Retensi data mentah (hari)">
              <Input
                type="number"
                min={7}
                max={730}
                value={draft.visitors.retentionDays}
                onChange={(e) => setGroup("visitors", { retentionDays: Number(e.target.value) })}
              />
            </Field>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 border-t border-border pt-4">
          <form action={saveAction}>
            <input type="hidden" name="group" value={tab} />
            <input type="hidden" name="payload" value={payload} />
            <Button type="submit" disabled={savePending || resetPending}>
              {savePending ? "Menyimpan…" : "Simpan tab ini"}
            </Button>
          </form>
          <form
            action={resetAction}
            onSubmit={(event) => {
              resetConfirm.guard(event, "Reset tab ini ke nilai bawaan? Perubahan tersimpan akan diganti.");
            }}
          >
            <input type="hidden" name="group" value={tab} />
            <Button type="submit" variant="outline" disabled={savePending || resetPending}>
              Reset ke bawaan
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
