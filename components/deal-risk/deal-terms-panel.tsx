import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";
import type { Bonus, Deal } from "@/db/schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
} from "@/components/ui/card";
import { DealTypeBadge, PlainBadge } from "@/components/ui/badge";
import {
  getDealInputStatuses,
  isSettlementTermsDeal,
  type DealInputStatus,
  type SettlementTerms,
  type TermsStatusSummary,
} from "@/lib/settlementTerms";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

type InputState = DealInputStatus["state"];

const INPUT_STATE_COPY: Record<
  InputState,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  complete: {
    label: "Set",
    className: "bg-brand-50 text-brand-800 ring-brand-200/80",
    icon: CheckCircle2,
  },
  missing: {
    label: "Missing",
    className: "bg-rose-50 text-rose-800 ring-rose-200/80",
    icon: AlertTriangle,
  },
  needs_agent: {
    label: "Needs agent",
    className: "bg-rose-50 text-rose-800 ring-rose-200/80",
    icon: AlertTriangle,
  },
  info: {
    label: "Reference",
    className: "bg-ink-50 text-ink-600 ring-ink-200/80",
    icon: ClipboardCheck,
  },
};

export function DealTermsPanel({
  showId,
  deal,
  terms,
  summary,
  bonuses = [],
  className,
  showNotes = true,
  showActions = true,
  mode = "detail",
}: {
  showId: string;
  deal: Deal | null;
  terms: SettlementTerms;
  summary: TermsStatusSummary;
  bonuses?: Bonus[];
  className?: string;
  showNotes?: boolean;
  showActions?: boolean;
  mode?: "summary" | "detail";
}) {
  const scoped = isSettlementTermsDeal(deal);
  const isSummary = mode === "summary";
  const isApproved = summary.state === "terms_approved";
  const accent =
    isApproved
      ? "brand"
      : summary.state === "missing_terms" ||
          summary.state === "needs_agent_confirmation"
        ? "rose"
        : scoped
          ? "amber"
          : undefined;

  return (
    <Card accent={accent} className={className}>
      <CardHeader>
        <div>
          <CardTitle>Deal Inputs</CardTitle>
          <CardDescription>
            {isSummary
              ? isApproved
                ? "Current deal economics and agent-approved inputs."
                : "Current deal economics and approval blocker."
              : "Base deal economics, required payout treatments, and current approval status in one place."}
          </CardDescription>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {deal && <DealTypeBadge type={deal.dealType} />}
          {scoped && <PlainBadge variant={badgeVariant(summary)}>{summary.label}</PlainBadge>}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {deal ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field
                label="Guarantee"
                mono
                value={
                  deal.guaranteeAmount != null
                    ? formatMoney(deal.guaranteeAmount)
                    : "-"
                }
              />
              <Field
                label="Percentage"
                mono
                value={
                  deal.percentage != null
                    ? `${Math.round(deal.percentage * 100)}% ${
                        deal.percentageBasis
                          ? `of ${deal.percentageBasis}`
                          : ""
                      }`
                    : "-"
                }
              />
              <Field
                label="General expense cap"
                mono
                value={deal.expenseCap != null ? formatMoney(deal.expenseCap) : "-"}
              />
              <Field
                label="Hospitality cap"
                mono
                value={
                  deal.hospitalityCap != null
                    ? formatMoney(deal.hospitalityCap)
                    : "-"
                }
              />
            </div>

            {scoped && isSummary && (
              <div
                className={cn(
                  "flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between",
                  isApproved
                    ? "border-brand-200/70 bg-brand-50/30"
                    : "border-rose-200/70 bg-rose-50/40",
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white ring-1",
                      isApproved ? "ring-brand-200/80" : "ring-rose-200/80",
                    )}
                  >
                    {isApproved ? (
                      <CheckCircle2 className="h-4 w-4 text-brand-700" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-700" />
                    )}
                  </div>
                  <div>
                    <div
                      className={cn(
                        "text-[13px] font-semibold",
                        isApproved ? "text-brand-900" : "text-rose-900",
                      )}
                    >
                      {summary.label}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-700">
                      {summary.description}
                    </p>
                    {summary.totalCount > 0 && (
                      <div className="mt-2 text-[11.5px] text-ink-500">
                        <span className="font-mono tabular text-ink-800">
                          {summary.completedCount}
                        </span>{" "}
                        complete ·{" "}
                        <span
                          className={cn(
                            "font-mono tabular",
                            summary.missingCount > 0
                              ? "text-rose-800"
                              : "text-ink-800",
                          )}
                        >
                          {summary.missingCount}
                        </span>{" "}
                        missing
                        {summary.needsAgentCount > 0 && (
                          <>
                            {" "}
                            ·{" "}
                            <span className="font-mono tabular text-rose-800">
                              {summary.needsAgentCount}
                            </span>{" "}
                            needs agent
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {showActions && (
                  <Link href={`/shows/${showId}/risk-review`} className="shrink-0">
                    <Button variant={isApproved ? "secondary" : "danger"} size="lg">
                      <ClipboardCheck className="h-4 w-4" />
                      Review deal inputs
                    </Button>
                  </Link>
                )}
              </div>
            )}

            {scoped && !isSummary && (
              <div className="rounded-lg bg-canvas-soft p-4 ring-1 ring-ink-200/60">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="eyebrow text-[10px] text-ink-500">
                      Deal inputs
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
                      Missing means Mariana still needs to review or save the
                      value. None is valid after save.
                    </p>
                  </div>
                  <PlainBadge variant={badgeVariant(summary)}>
                    {summary.completedCount}/{summary.totalCount} treatments
                  </PlainBadge>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {getDealInputStatuses(deal, terms).map((item) => (
                    <InputFlag key={item.label} {...item} />
                  ))}
                </div>
              </div>
            )}

            {scoped && showActions && !isSummary && (
              <div className="flex flex-col gap-3 rounded-lg border border-ink-100/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-relaxed text-ink-700">
                  {summary.description}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link href={`/shows/${showId}/risk-review`}>
                    <Button variant="brand" size="sm">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Review deal inputs
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {!isSummary && bonuses.length > 0 && (
              <div className="rounded-lg bg-brand-50/20 p-4 ring-1 ring-brand-200/50">
                <div className="eyebrow mb-2.5 text-[10px] text-brand-800">
                  Bonuses & escalators
                </div>
                <ul className="space-y-2">
                  {bonuses.map((bonus, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-[12.5px] text-ink-800"
                    >
                      <PlainBadge variant="brand">{bonus.type}</PlainBadge>
                      <span className="leading-relaxed">{bonus.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!isSummary && showNotes && deal.dealNotesFreetext && (
              <div>
                <div className="eyebrow mb-2 text-[10px] text-ink-500">
                  Deal notes
                </div>
                <div
                  className="rounded-lg bg-canvas-soft p-4 text-[13px] font-[450] leading-relaxed text-ink-800 ring-1 ring-ink-200/50"
                  style={{ fontStyle: "italic" }}
                >
                  {deal.dealNotesFreetext}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-[13px] text-ink-400">No deal entered yet.</div>
        )}
      </CardContent>
    </Card>
  );
}

function InputFlag({
  label,
  value,
  state,
  note,
}: {
  label: string;
  value: string;
  state: InputState;
  note?: string;
}) {
  const copy = INPUT_STATE_COPY[state];
  const Icon = copy.icon;

  return (
    <div className="rounded-md bg-white p-3 ring-1 ring-ink-200/70">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-ink-900">{label}</div>
          <div className="mt-1 text-[11.5px] leading-snug text-ink-500">
            {value}
          </div>
          {note && (
            <div className="mt-1 text-[11px] leading-snug text-ink-400">
              {note}
            </div>
          )}
        </div>
        {state !== "info" && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset",
              copy.className,
            )}
          >
            <Icon className="h-3 w-3" />
            {copy.label}
          </span>
        )}
      </div>
    </div>
  );
}

function badgeVariant(summary: TermsStatusSummary) {
  if (summary.state === "terms_approved") return "brand";
  if (
    summary.state === "missing_terms" ||
    summary.state === "needs_agent_confirmation"
  )
    return "rose";
  if (summary.state === "ready_to_send") return "sky";
  return "amber";
}
