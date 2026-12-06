"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Film, ImagePlus, ShieldAlert, Sparkles } from "lucide-react";
import { parseVideoEmbed } from "@/lib/media";
import { OpportunityCover } from "./OpportunityCover";
import { typeIcon } from "./opportunityMeta";

export function SubmitOpportunityClient({ locale }: { locale: "ar" | "ckb" | "kmr" | "en" }) {
  const t = useTranslations("Submit");
  const tOpp = useTranslations("Opportunities");
  const tc = useTranslations("Common");
  const [title, setTitle] = useState("");
  const [providerName, setProviderName] = useState("");
  const [type, setType] = useState("scholarship");
  const [sourceUrl, setSourceUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [deadline, setDeadline] = useState("");
  const [rolling, setRolling] = useState(false);
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<"idle" | "done" | "scam" | "error">("idle");

  const Icon = typeIcon[type] ?? Sparkles;
  const isVideo = Boolean(parseVideoEmbed(mediaUrl));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("idle");
    const res = await fetch("/api/opportunities/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        title,
        providerName,
        sourceUrl,
        imageUrl: imageUrl.trim() || undefined,
        mediaUrl: mediaUrl.trim() || undefined,
        deadline: rolling ? "" : deadline,
        rolling,
        summary,
        locale,
      }),
    });
    if (res.ok) {
      setStatus("done");
      setTitle("");
      setProviderName("");
      setSourceUrl("");
      setImageUrl("");
      setMediaUrl("");
      setDeadline("");
      setRolling(false);
      setSummary("");
    } else if (res.status === 422) {
      setStatus("scam");
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_0.85fr]">
      <form onSubmit={handleSubmit} className="card-3d flex flex-col gap-4 p-6">
        <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
          <span>{t("titleLabel")}</span>
          <input
            type="text"
            required
            minLength={4}
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="field"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
            <span>{t("providerLabel")}</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              className="field"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
            <span>{t("typeLabel")}</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className="field">
              <option value="scholarship">{tOpp("typeScholarship")}</option>
              <option value="exchange">{tOpp("typeExchange")}</option>
              <option value="fellowship">{tOpp("typeFellowship")}</option>
              <option value="training">{tOpp("typeTraining")}</option>
              <option value="internship">{tOpp("typeInternship")}</option>
              <option value="competition">{tc("type_competition")}</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
          <span>{t("sourceUrlLabel")}</span>
          <input
            type="url"
            required
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://..."
            className="field"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
            <span className="flex items-center gap-1.5">
              <ImagePlus className="size-4 text-accent" aria-hidden="true" />
              {t("imageUrlLabel")}
            </span>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://.../poster.jpg"
              className="field"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
            <span className="flex items-center gap-1.5">
              <Film className="size-4 text-violet" aria-hidden="true" />
              {t("mediaUrlLabel")}
            </span>
            <input
              type="url"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="field"
            />
          </label>
        </div>
        <p className="text-start text-xs text-muted">{t("mediaHint")}</p>

        <div className="grid items-end gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
            <span>{t("deadlineLabel")}</span>
            <input
              type="date"
              disabled={rolling}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="field"
            />
          </label>

          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-start text-sm font-medium">
            <input
              type="checkbox"
              className="accent-[var(--color-accent)]"
              checked={rolling}
              onChange={(e) => setRolling(e.target.checked)}
            />
            <span>{t("rollingLabel")}</span>
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-start text-sm font-semibold">
          <span>{t("summaryLabel")}</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="field py-3"
          />
        </label>

        <div>
          <button type="submit" className="btn btn-primary min-h-12 px-6 text-base">
            {t("submitBtn")}
          </button>
        </div>

        {status === "done" && (
          <p className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success-soft p-3.5 text-start text-sm font-medium text-success">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            {t("submittedMsg")}
          </p>
        )}
        {status === "scam" && (
          <p className="flex items-center gap-2 rounded-2xl border border-danger/30 bg-danger-soft p-3.5 text-start text-sm font-medium text-danger">
            <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
            {t("scamBlockedMsg")}
          </p>
        )}
      </form>

      {/* Live 3D Visual Card Preview */}
      <aside className="flex flex-col gap-3 lg:sticky lg:top-22 lg:self-start">
        <p className="text-start text-sm font-semibold text-muted">{t("previewTitle")}</p>
        <div className="card-3d group overflow-hidden">
          <OpportunityCover
            imageUrl={imageUrl.trim() || null}
            type={type}
            alt={title || t("titleLabel")}
            mediaCount={mediaUrl.trim() && !isVideo ? 1 : 0}
            videoCount={isVideo ? 1 : 0}
          >
            <span className="glass-pill chip absolute start-3 top-3 text-[11px]">
              <Icon className="size-3.5" aria-hidden="true" />
              {tc(`type_${type}`)}
            </span>
          </OpportunityCover>
          <div className="flex flex-col gap-2 p-5 text-start">
            <h3 className="line-clamp-2 text-lg font-extrabold leading-snug">
              {title.trim() || t("titleLabel")}
            </h3>
            <p className="text-xs font-semibold text-muted">{providerName.trim() || t("providerLabel")}</p>
            {summary.trim() && <p className="line-clamp-3 text-sm text-muted">{summary}</p>}
          </div>
        </div>
      </aside>
    </div>
  );
}
