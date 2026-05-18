import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlainBadge } from "@/components/ui/badge";
import type { TermsStatusSummary } from "@/lib/settlementTerms";

const STATE_COPY: Record<
  TermsStatusSummary["state"],
  {
    accent?: "brand" | "amber" | "rose" | "sky";
    badge: "default" | "amber" | "brand" | "rose" | "sky";
    icon: typeof AlertTriangle;
  }
> = {
  not_in_scope: { badge: "default", icon: ShieldCheck },
  missing_terms: { accent: "rose", badge: "rose", icon: AlertTriangle },
  needs_agent_confirmation: {
    accent: "rose",
    badge: "rose",
    icon: AlertTriangle,
  },
  ready_to_send: { accent: "sky", badge: "sky", icon: Mail },
  pending_approval: { accent: "amber", badge: "amber", icon: Mail },
  terms_approved: { accent: "brand", badge: "brand", icon: CheckCircle2 },
};

export function TermsApprovalPanel({
  showId,
  summary,
  compact = false,
}: {
  showId: string;
  summary: TermsStatusSummary;
  compact?: boolean;
}) {
  if (summary.state === "not_in_scope") return null;

  const copy = STATE_COPY[summary.state];
  const Icon = copy.icon;

  return (
    <Card accent={copy.accent}>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-canvas-soft ring-1 ring-ink-200/70">
            <Icon className="h-4 w-4 text-ink-700" />
          </div>
          <div>
            <CardTitle>Deal Inputs Approval</CardTitle>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
              Required deal inputs for Vs and % Net deals. This confirms inputs,
              not final settlement math.
            </p>
          </div>
        </div>
        <PlainBadge variant={copy.badge}>{summary.label}</PlainBadge>
      </CardHeader>
      <CardContent
        className={
          compact
            ? "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            : "space-y-4"
        }
      >
        <div>
          <p className="text-[13px] leading-relaxed text-ink-700">
            {summary.description}
          </p>
          {summary.totalCount > 0 && (
            <div className="mt-2 flex items-center gap-3 text-[11.5px] text-ink-400">
              <span>
                <span className="font-mono tabular text-ink-700">
                  {summary.completedCount}
                </span>{" "}
                complete
              </span>
              <span>
                <span className="font-mono tabular text-ink-700">
                  {summary.missingCount}
                </span>{" "}
                missing
              </span>
              {summary.needsAgentCount > 0 && (
                <span>
                  <span className="font-mono tabular text-rose-800">
                    {summary.needsAgentCount}
                  </span>{" "}
                  needs agent
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href={`/shows/${showId}/risk-review`}>
            <Button variant="secondary" size="sm">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Review deal inputs
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
