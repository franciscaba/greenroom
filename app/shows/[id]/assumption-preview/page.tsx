import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { getShowById } from "@/lib/queries";
import { formatShowDateFull } from "@/lib/format";
import {
  buildApprovalEmail,
  computeTermsStatus,
  parseSettlementTerms,
} from "@/lib/settlementTerms";
import { Button } from "@/components/ui/button";
import { DealTypeBadge, PlainBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logomark } from "@/components/brand/logo";
import { confirmAsAgent, sendApprovalEmail } from "../risk-review/actions";

export default async function AssumptionPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getShowById(id);
  if (!data || !data.deal) notFound();

  const { show, artist, agent, deal, venue } = data;
  const terms = parseSettlementTerms(deal);
  const summary = computeTermsStatus(deal, terms);
  const email = buildApprovalEmail({
    artistName: artist?.name ?? "Artist",
    showDate: formatShowDateFull(show.date),
    venueName: venue?.name ?? "The Crescent",
    agentName: agent?.name,
    deal,
    terms,
  });

  const canSend = summary.state === "ready_to_send";
  const canConfirm =
    summary.state === "pending_approval" || summary.state === "terms_approved";

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-ink-200/70 bg-canvas-soft px-10 py-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-6">
          <Link
            href={`/shows/${show.id}/risk-review`}
            className="inline-flex items-center gap-1 text-[12px] text-ink-400 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to inputs
          </Link>
          <div className="flex items-center gap-2">
            <PlainBadge
              variant={
                summary.state === "terms_approved"
                  ? "brand"
                  : summary.state === "pending_approval"
                    ? "amber"
                    : "sky"
              }
            >
              {summary.label}
            </PlainBadge>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-10 py-10">
        <div className="mb-10 flex items-start justify-between gap-8 border-b border-ink-200/70 pb-8">
          <div>
            <div className="mb-5 flex items-center gap-2">
              <Logomark size={34} />
              <div>
                <div className="font-display text-[18px] leading-none text-ink-900">
                  Greenroom
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  Approval email preview
                </div>
              </div>
            </div>
            <h1
              className="font-display text-[44px] font-medium leading-[1.05] text-ink-900"
              style={{ letterSpacing: "-0.02em", fontOpticalSizing: "auto" }}
            >
              {artist?.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-500">
              <span>{formatShowDateFull(show.date)}</span>
              <span className="text-ink-300">·</span>
              <span>{venue?.name ?? "The Crescent"}</span>
              <DealTypeBadge type={deal.dealType} />
            </div>
          </div>
          <div className="min-w-[240px] rounded-lg border border-ink-200/70 bg-canvas-soft p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              Agent
            </div>
            <div className="mt-1 text-[13px] font-medium text-ink-900">
              {agent?.name ?? "No agent"}
            </div>
            <div className="mt-0.5 text-[12px] text-ink-500">
              {agent?.email ?? "No email"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-6">
            <Card accent="sky">
              <CardHeader>
                <div>
                  <CardTitle>Email to agent</CardTitle>
                  <CardDescription>
                    Prototype preview only. No real email is delivered.
                  </CardDescription>
                </div>
                <PlainBadge variant="sky">Email workflow</PlainBadge>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap rounded-lg bg-canvas-soft p-4 font-mono text-[12.5px] leading-relaxed text-ink-800 ring-1 ring-ink-200/70">
                  {email}
                </pre>
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Approval actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <form action={sendApprovalEmail}>
                  <input type="hidden" name="showId" value={show.id} />
                  <input type="hidden" name="dealId" value={deal.id} />
                  <Button
                    variant="brand"
                    size="sm"
                    disabled={!canSend}
                    className="w-full"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Send email
                  </Button>
                </form>
                <form action={confirmAsAgent}>
                  <input type="hidden" name="showId" value={show.id} />
                  <input type="hidden" name="dealId" value={deal.id} />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canConfirm || summary.state === "terms_approved"}
                    className="w-full"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm as agent
                  </Button>
                </form>
                <p className="text-[11.5px] leading-relaxed text-ink-400">
                  In production, the agent would confirm from a secure emailed
                  link. This button simulates that click.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
                <PlainBadge
                  variant={
                    summary.state === "terms_approved"
                      ? "brand"
                      : summary.state === "pending_approval"
                        ? "amber"
                        : "default"
                  }
                >
                  {summary.label}
                </PlainBadge>
              </CardHeader>
              <CardContent>
                <p className="text-[13px] leading-relaxed text-ink-600">
                  {summary.description}
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
    </div>
  );
}
