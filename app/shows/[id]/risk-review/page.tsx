import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getShowById } from "@/lib/queries";
import { formatShowDateFull } from "@/lib/format";
import {
  computeTermsStatus,
  parseSettlementTerms,
  shouldShowDealNotApproved,
} from "@/lib/settlementTerms";
import { DealTypeBadge, StatusBadge } from "@/components/ui/badge";
import { DealInputsClient } from "./deal-inputs-client";

export default async function RiskReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getShowById(id);
  if (!data || !data.deal) notFound();

  const { show, artist, agent, agency, deal, venue } = data;
  const terms = parseSettlementTerms(deal);
  const summary = computeTermsStatus(deal, terms);
  const lifecycleStatus = shouldShowDealNotApproved(summary)
    ? "deal_not_approved"
    : show.status;

  return (
    <div className="px-12 py-10 max-w-7xl">
      <Link
        href={`/shows/${show.id}`}
        className="inline-flex items-center gap-1 text-[12px] text-ink-400 hover:text-ink-900 mb-8 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to show
      </Link>

      <div className="mb-10">
        <div className="mb-4 flex items-center gap-1.5">
          <StatusBadge status={lifecycleStatus} />
          <DealTypeBadge type={deal.dealType} />
        </div>
        <h1
          className="font-display text-[48px] font-medium leading-[1.05] text-ink-900"
          style={{ letterSpacing: "-0.02em", fontOpticalSizing: "auto" }}
        >
          Deal Inputs
        </h1>
        <div className="mt-3 text-[14px] text-ink-400">
          {artist?.name} · {formatShowDateFull(show.date)}
        </div>
      </div>

      <DealInputsClient
        show={{ id: show.id, date: show.date }}
        artist={{ name: artist?.name ?? null }}
        agent={{
          name: agent
            ? `${agent.name}${agency ? ` · ${agency.name}` : ""}`
            : null,
          email: agent?.email ?? null,
        }}
        venueName={venue?.name ?? "The Crescent"}
        deal={deal}
        terms={terms}
      />
    </div>
  );
}
