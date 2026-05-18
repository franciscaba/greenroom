import type { Bonus, Deal } from "@/db/schema";
import { parseBonuses } from "@/lib/dealMath";
import { formatMoney } from "@/lib/format";

export type MarketingRecoupTreatment =
  | "none"
  | "inside_expense_cap"
  | "outside_expense_cap"
  | "deduct_before_percentage"
  | "agent_confirmation_needed";

export type OverageTreatment =
  | "none"
  | "venue_absorbs"
  | "artist_pays"
  | "agent_preapproval_required"
  | "agent_confirmation_needed";

export type PriorAdvanceTreatment =
  | "none"
  | "deduct_before_percentage"
  | "deduct_after_percentage"
  | "agent_confirmation_needed";

export type ApprovalStatus = "not_sent" | "sent" | "approved";

export type CapCategory =
  | "general_expense"
  | "hospitality"
  | "marketing"
  | "production"
  | "other";

export type DeductionType =
  | "marketing_recoup"
  | "production_recoup"
  | "prior_advance"
  | "other";

export type DeductionTreatment =
  | "inside_cap"
  | "outside_cap"
  | "deducted_from_gross"
  | "deducted_from_net"
  | "deducted_from_artist_share"
  | "other";

export type OverageCategory = "hospitality" | "production" | "marketing" | "other";

export type OverageTreatmentV2 =
  | "venue_absorbs"
  | "artist_pays"
  | "shared_percentage";

export type ConditionalType =
  | "sellout_bonus"
  | "gross_threshold_bonus"
  | "walkout"
  | "ratchet"
  | "other";

export type ConditionalTrigger =
  | "sellout"
  | "gross_threshold"
  | "net_threshold"
  | "capacity_percent"
  | "breakeven";

export type PayoutEffectType =
  | "flat_bonus"
  | "percentage_bonus"
  | "percentage_change"
  | "artist_share";

export type CapTerm = {
  id: string;
  category: CapCategory | null;
  categoryOther?: string | null;
  amount: number | null;
};

export type DeductionTerm = {
  id: string;
  type: DeductionType | null;
  typeOther?: string | null;
  amount: number | null;
  treatment: DeductionTreatment | null;
  treatmentOther?: string | null;
};

export type OverageTerm = {
  id: string;
  category: OverageCategory | null;
  categoryOther?: string | null;
  treatment: OverageTreatmentV2 | null;
  sharedPercentage: number | null;
};

export type ConditionalTerm = {
  id: string;
  type: ConditionalType | null;
  typeOther?: string | null;
  trigger: ConditionalTrigger | null;
  triggerValue: number | null;
  payoutEffectType: PayoutEffectType | null;
  payoutEffectValue: number | null;
  stacks: boolean;
  label: string | null;
};

export type SettlementTerms = {
  marketingRecoupTreatment: MarketingRecoupTreatment | null;
  hospitalityOverageTreatment: OverageTreatment | null;
  productionOverageTreatment: OverageTreatment | null;
  priorAdvanceTreatment: PriorAdvanceTreatment | null;
  approvalStatus: ApprovalStatus;
  approvedAt: string | null;
  caps: CapTerm[];
  deductions: DeductionTerm[];
  overages: OverageTerm[];
  conditionals: ConditionalTerm[];
  otherTerms: string | null;
};

export type TermsStatus =
  | "not_in_scope"
  | "missing_terms"
  | "needs_agent_confirmation"
  | "ready_to_send"
  | "pending_approval"
  | "terms_approved";

export type TermsStatusSummary = {
  state: TermsStatus;
  label: string;
  description: string;
  missingCount: number;
  needsAgentCount: number;
  completedCount: number;
  totalCount: number;
};

export type DealInputStatus = {
  label: string;
  value: string;
  state: "complete" | "missing" | "needs_agent" | "info";
  note?: string;
};

type ApprovalEmailInput = {
  artistName: string;
  showDate: string;
  venueName: string;
  agentName?: string | null;
  deal: Deal;
  terms: SettlementTerms;
};

const TERMS_DEAL_TYPES = new Set(["vs", "percentage_of_net"]);

export const MARKETING_RECOUP_OPTIONS: {
  value: MarketingRecoupTreatment;
  label: string;
}[] = [
  { value: "none", label: "None" },
  { value: "inside_expense_cap", label: "Included inside expense cap" },
  { value: "outside_expense_cap", label: "In addition to expense cap" },
  { value: "deduct_before_percentage", label: "Deduct before artist percentage" },
  { value: "agent_confirmation_needed", label: "Agent confirmation needed" },
];

export const OVERAGE_OPTIONS: { value: OverageTreatment; label: string }[] = [
  { value: "none", label: "None" },
  { value: "venue_absorbs", label: "Venue absorbs" },
  { value: "artist_pays", label: "Artist pays" },
  { value: "agent_preapproval_required", label: "Agent preapproval required" },
  { value: "agent_confirmation_needed", label: "Agent confirmation needed" },
];

export const PRIOR_ADVANCE_OPTIONS: {
  value: PriorAdvanceTreatment;
  label: string;
}[] = [
  { value: "none", label: "None" },
  { value: "deduct_before_percentage", label: "Deduct before artist percentage" },
  { value: "deduct_after_percentage", label: "Deduct after artist percentage" },
  { value: "agent_confirmation_needed", label: "Agent confirmation needed" },
];

const EMPTY_TERMS: SettlementTerms = {
  marketingRecoupTreatment: null,
  hospitalityOverageTreatment: null,
  productionOverageTreatment: null,
  priorAdvanceTreatment: null,
  approvalStatus: "not_sent",
  approvedAt: null,
  caps: [],
  deductions: [],
  overages: [],
  conditionals: [],
  otherTerms: null,
};

export const DEFAULT_REVIEWED_TERMS: SettlementTerms = {
  marketingRecoupTreatment: "none",
  hospitalityOverageTreatment: "none",
  productionOverageTreatment: "none",
  priorAdvanceTreatment: "none",
  approvalStatus: "not_sent",
  approvedAt: null,
  caps: [],
  deductions: [],
  overages: [],
  conditionals: [],
  otherTerms: null,
};

export function isSettlementTermsDeal(deal: Deal | null) {
  return !!deal && TERMS_DEAL_TYPES.has(deal.dealType);
}

export function parseSettlementTerms(deal: Deal | null): SettlementTerms {
  if (!deal?.settlementTermsJson) return withDerivedTerms(deal, { ...EMPTY_TERMS });

  try {
    const parsed = JSON.parse(deal.settlementTermsJson) as Partial<SettlementTerms>;
    return withDerivedTerms(deal, {
      marketingRecoupTreatment: isMarketingTreatment(
        parsed.marketingRecoupTreatment,
      )
        ? parsed.marketingRecoupTreatment
        : null,
      hospitalityOverageTreatment: isOverageTreatment(
        parsed.hospitalityOverageTreatment,
      )
        ? parsed.hospitalityOverageTreatment
        : null,
      productionOverageTreatment: isOverageTreatment(
        parsed.productionOverageTreatment,
      )
        ? parsed.productionOverageTreatment
        : null,
      priorAdvanceTreatment: isPriorAdvanceTreatment(
        parsed.priorAdvanceTreatment,
      )
        ? parsed.priorAdvanceTreatment
        : null,
      approvalStatus: isApprovalStatus(parsed.approvalStatus)
        ? parsed.approvalStatus
        : "not_sent",
      approvedAt:
        typeof parsed.approvedAt === "string" && parsed.approvedAt.length > 0
          ? parsed.approvedAt
          : null,
      caps: Array.isArray(parsed.caps) ? parsed.caps.map(normalizeCap) : [],
      deductions: Array.isArray(parsed.deductions)
        ? parsed.deductions.map(normalizeDeduction)
        : [],
      overages: Array.isArray(parsed.overages)
        ? parsed.overages.map(normalizeOverage)
        : [],
      conditionals: Array.isArray(parsed.conditionals)
        ? parsed.conditionals.map(normalizeConditional)
        : [],
      otherTerms:
        typeof parsed.otherTerms === "string" && parsed.otherTerms.length > 0
          ? parsed.otherTerms
          : null,
    });
  } catch {
    return withDerivedTerms(deal, { ...EMPTY_TERMS });
  }
}

export function serializeSettlementTerms(terms: SettlementTerms) {
  return JSON.stringify(terms);
}

export function computeTermsStatus(
  deal: Deal | null,
  terms: SettlementTerms,
): TermsStatusSummary {
  if (!isSettlementTermsDeal(deal)) {
    return {
      state: "not_in_scope",
      label: "Not in scope",
      description: "Deal Inputs Approval applies to Vs and % Net deals.",
      missingCount: 0,
      needsAgentCount: 0,
      completedCount: 0,
      totalCount: 0,
    };
  }

  const inputStatuses = getDealInputStatuses(deal, terms).filter(
    (input) => input.state !== "info",
  );
  const missingCount = inputStatuses.filter(
    (input) => input.state === "missing",
  ).length;
  const needsAgentCount = inputStatuses.filter(
    (input) => input.state === "needs_agent",
  ).length;
  const completedCount =
    inputStatuses.length - missingCount - needsAgentCount;

  if (missingCount > 0) {
    return {
      state: "missing_terms",
      label: "Missing inputs",
      description: `${missingCount} deal input${missingCount === 1 ? "" : "s"} need${missingCount === 1 ? "s" : ""} a reviewed value before approval can be sent.`,
      missingCount,
      needsAgentCount,
      completedCount,
      totalCount: inputStatuses.length,
    };
  }

  if (needsAgentCount > 0) {
    return {
      state: "needs_agent_confirmation",
      label: "Missing inputs",
      description: `${needsAgentCount} deal input${needsAgentCount === 1 ? "" : "s"} still need${needsAgentCount === 1 ? "s" : ""} agent confirmation before terms can be approved.`,
      missingCount,
      needsAgentCount,
      completedCount,
      totalCount: inputStatuses.length,
    };
  }

  if (terms.approvalStatus === "approved") {
    return {
      state: "terms_approved",
      label: "Approved",
      description:
        "The required deal inputs are complete and the agent has confirmed the approval email.",
      missingCount,
      needsAgentCount,
      completedCount: inputStatuses.length,
      totalCount: inputStatuses.length,
    };
  }

  if (terms.approvalStatus === "sent") {
    return {
      state: "pending_approval",
      label: "Requires approval",
      description:
        "This deal has not been signed off by the agent yet. The approval email has been sent and is waiting on agent confirmation.",
      missingCount,
      needsAgentCount,
      completedCount: inputStatuses.length,
      totalCount: inputStatuses.length,
    };
  }

  return {
    state: "ready_to_send",
    label: "Requires approval",
    description:
      "This deal has not been signed off by the agent yet. Send the approval email to request confirmation.",
    missingCount,
    needsAgentCount,
    completedCount: inputStatuses.length,
    totalCount: inputStatuses.length,
  };
}

export function shouldShowDealNotApproved(summary: TermsStatusSummary) {
  return summary.state !== "not_in_scope" && summary.state !== "terms_approved";
}

export function getTreatmentStatus(value: string | null | undefined) {
  if (value == null) return "missing";
  if (value === "agent_confirmation_needed") return "needs_agent";
  return "complete";
}

export function getDealInputStatuses(
  deal: Deal | null,
  terms: SettlementTerms,
): DealInputStatus[] {
  if (!deal) return [];

  const capStatuses = terms.caps.flatMap((cap, index): DealInputStatus[] => {
    if (!cap.category && cap.amount == null) return [];
    return [
      {
        label: `Cap ${index + 1}`,
        value: formatCap(cap),
        state: cap.category && cap.amount != null ? "complete" : "missing",
      },
    ];
  });

  const deductionStatuses = terms.deductions.flatMap(
    (deduction, index): DealInputStatus[] => {
      if (!deduction.type && deduction.amount == null) return [];
      return [
        {
          label: `Deduction ${index + 1}`,
          value: formatDeduction(deduction),
          state:
            deduction.type && deduction.amount != null ? "complete" : "missing",
        },
      ];
    },
  );

  const overageStatuses = terms.overages.flatMap(
    (overage, index): DealInputStatus[] => {
      if (!overage.category) return [];
      return [
        {
          label: `Overage ${index + 1}`,
          value: formatOverage(overage),
          state:
            overage.category &&
            (overage.treatment !== "shared_percentage" ||
              overage.sharedPercentage != null)
              ? "complete"
              : "missing",
        },
      ];
    },
  );

  const conditionalStatuses = terms.conditionals.flatMap(
    (conditional, index): DealInputStatus[] => {
      const untouched =
        !conditional.type &&
        !conditional.label;
      if (untouched) return [];
      return [
        {
          label: `Conditional ${index + 1}`,
          value: formatConditional(conditional),
          state: conditional.type ? "complete" : "missing",
        },
      ];
    },
  );

  return [
    ...(deal.dealType === "vs"
      ? [
          {
            label: "Guarantee",
            value:
              deal.guaranteeAmount != null
                ? formatMoney(deal.guaranteeAmount)
                : "Missing",
            state: deal.guaranteeAmount != null ? "complete" : "missing",
          } satisfies DealInputStatus,
        ]
      : []),
    {
      label: "Percentage",
      value:
        deal.percentage != null
          ? `${Math.round(deal.percentage * 100)}%`
          : "Missing",
      state: deal.percentage != null ? "complete" : "missing",
    },
    {
      label: "Percentage basis",
      value: deal.percentageBasis ?? "Missing",
      state: deal.percentageBasis ? "complete" : "missing",
    },
    ...capStatuses,
    ...deductionStatuses,
    ...overageStatuses,
    ...conditionalStatuses,
  ];
}

export function getTreatmentLabel(value: string | null | undefined) {
  if (!value) return "Missing";
  const allOptions = [
    ...MARKETING_RECOUP_OPTIONS,
    ...OVERAGE_OPTIONS,
    ...PRIOR_ADVANCE_OPTIONS,
  ];
  return allOptions.find((option) => option.value === value)?.label ?? value;
}

export function buildTermsSummary(deal: Deal, terms: SettlementTerms) {
  const intro =
    deal.dealType === "vs"
      ? `${formatMoney(deal.guaranteeAmount)} guarantee vs ${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}, whichever is greater.`
      : `${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}.`;

  return [
    intro,
    terms.caps.length > 0
      ? `Caps: ${terms.caps.map(formatCap).join("; ")}.`
      : null,
    terms.deductions.length > 0
      ? `Deductions/recoups: ${terms.deductions.map(formatDeduction).join("; ")}.`
      : null,
    terms.overages.length > 0
      ? `Overages: ${terms.overages.map(formatOverage).join("; ")}.`
      : null,
    terms.conditionals.length > 0
      ? `Conditionals: ${terms.conditionals.map(formatConditional).join("; ")}.`
      : null,
    terms.otherTerms ? `Other: ${terms.otherTerms}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

export function getApprovalStatusLabel(status: ApprovalStatus) {
  return status.replace("_", " ");
}

export function buildApprovalEmail({
  artistName,
  showDate,
  venueName,
  agentName,
  deal,
  terms,
}: ApprovalEmailInput) {
  const bonuses = parseBonuses(deal);
  const greeting = agentName ? `Hi ${agentName},` : "Hi,";

  return [
    `Subject: Approval requested: ${artistName} deal inputs`,
    "",
    greeting,
    "",
    `Before show night, I want to confirm the payout-impacting deal inputs for ${artistName} at ${venueName} on ${showDate}.`,
    "",
    "Base deal:",
    `- Deal: ${deal.dealType === "vs" ? `${formatMoney(deal.guaranteeAmount)} vs ` : ""}${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}`,
    bonuses.length > 0 ? `- Bonuses: ${formatBonuses(bonuses)}` : null,
    "",
    "Deal inputs for approval:",
    ...terms.caps.map((cap) => `- Cap: ${formatCap(cap)}`),
    ...terms.deductions.map(
      (deduction) => `- Deduction/recoup: ${formatDeduction(deduction)}`,
    ),
    ...terms.overages.map((overage) => `- Overage: ${formatOverage(overage)}`),
    ...terms.conditionals.map(
      (conditional) => `- Conditional: ${formatConditional(conditional)}`,
    ),
    terms.otherTerms ? `- Other: ${terms.otherTerms}` : null,
    "",
    "Please confirm these inputs or reply with corrections before settlement.",
    "",
    "Thanks,",
    "Mariana",
  ]
    .filter((line) => line != null)
    .join("\n");
}

function formatPercentage(deal: Deal) {
  return deal.percentage != null
    ? `${Math.round(deal.percentage * 100)}%`
    : "the agreed percentage";
}

function formatBonuses(bonuses: Bonus[]) {
  return bonuses.map((bonus) => bonus.label).join("; ");
}

function withDerivedTerms(deal: Deal | null, terms: SettlementTerms) {
  if (!deal) return terms;

  const caps: CapTerm[] = [...terms.caps];
  const hasGeneralCap = caps.some((cap) => cap.category === "general_expense");
  const hasHospitalityCap = caps.some((cap) => cap.category === "hospitality");

  if (!hasGeneralCap && deal.expenseCap != null) {
    caps.push({
      id: "cap_general_expense",
      category: "general_expense",
      amount: deal.expenseCap,
    });
  }
  if (!hasHospitalityCap && deal.hospitalityCap != null) {
    caps.push({
      id: "cap_hospitality",
      category: "hospitality",
      amount: deal.hospitalityCap,
    });
  }

  const conditionals =
    terms.conditionals.length > 0
      ? terms.conditionals
      : parseBonuses(deal).map(bonusToConditional);

  return {
    ...terms,
    caps,
    conditionals,
    otherTerms: terms.otherTerms ?? deal.dealNotesFreetext ?? null,
  };
}

function bonusToConditional(bonus: Bonus): ConditionalTerm {
  if (bonus.type === "gross_threshold") {
    return {
      id: `conditional_bonus_${bonus.type}_${bonus.threshold}`,
      type: "gross_threshold_bonus",
      trigger: "gross_threshold",
      triggerValue: bonus.threshold,
      payoutEffectType: "flat_bonus",
      payoutEffectValue: bonus.amount,
      stacks: bonus.stacks === true,
      label: bonus.label,
    };
  }

  if (bonus.type === "sellout") {
    return {
      id: `conditional_bonus_${bonus.type}_${bonus.amount}`,
      type: "sellout_bonus",
      trigger: "sellout",
      triggerValue: null,
      payoutEffectType: "flat_bonus",
      payoutEffectValue: bonus.amount,
      stacks: false,
      label: bonus.label,
    };
  }

  if (bonus.type === "attendance_threshold") {
    return {
      id: `conditional_bonus_${bonus.type}_${bonus.threshold}`,
      type: "other",
      typeOther: "Attendance threshold bonus",
      trigger: "capacity_percent",
      triggerValue: bonus.threshold,
      payoutEffectType: "flat_bonus",
      payoutEffectValue: bonus.amount,
      stacks: false,
      label: bonus.label,
    };
  }

  return {
    id: `conditional_bonus_${bonus.type}`,
    type: "ratchet",
    trigger: "gross_threshold",
    triggerValue: bonus.tiers[0]?.from ?? null,
    payoutEffectType: "percentage_change",
    payoutEffectValue: bonus.tiers[0]?.percentage
      ? bonus.tiers[0].percentage * 100
      : null,
    stacks: false,
    label: bonus.label,
  };
}

function normalizeCap(value: Partial<CapTerm>): CapTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("cap"),
    category: isCapCategory(value.category) ? value.category : null,
    categoryOther: stringOrNull(value.categoryOther),
    amount: numberOrNull(value.amount),
  };
}

function normalizeDeduction(value: Partial<DeductionTerm>): DeductionTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("deduction"),
    type: isDeductionType(value.type) ? value.type : null,
    typeOther: stringOrNull(value.typeOther),
    amount: numberOrNull(value.amount),
    treatment: isDeductionTreatment(value.treatment) ? value.treatment : null,
    treatmentOther: stringOrNull(value.treatmentOther),
  };
}

function normalizeOverage(value: Partial<OverageTerm>): OverageTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("overage"),
    category: isOverageCategory(value.category) ? value.category : null,
    categoryOther: stringOrNull(value.categoryOther),
    treatment: isOverageTreatmentV2(value.treatment) ? value.treatment : null,
    sharedPercentage: numberOrNull(value.sharedPercentage),
  };
}

function normalizeConditional(value: Partial<ConditionalTerm>): ConditionalTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("conditional"),
    type: isConditionalType(value.type) ? value.type : null,
    typeOther: stringOrNull(value.typeOther),
    trigger: isConditionalTrigger(value.trigger) ? value.trigger : null,
    triggerValue: numberOrNull(value.triggerValue),
    payoutEffectType: isPayoutEffectType(value.payoutEffectType)
      ? value.payoutEffectType
      : null,
    payoutEffectValue: numberOrNull(value.payoutEffectValue),
    stacks: value.stacks === true,
    label: stringOrNull(value.label),
  };
}

export function formatCap(cap: CapTerm) {
  const category = cap.category === "other" ? cap.categoryOther || "Other" : labelize(cap.category);
  return `${category || "Missing category"} · ${cap.amount != null ? formatMoney(cap.amount) : "Missing amount"}`;
}

export function formatDeduction(deduction: DeductionTerm) {
  const type =
    deduction.type === "other"
      ? deduction.typeOther || "Other"
      : labelize(deduction.type);
  const treatment =
    deduction.treatment === "other"
      ? deduction.treatmentOther || "Other treatment"
      : labelize(deduction.treatment);
  return [
    type || "Missing type",
    deduction.amount != null ? formatMoney(deduction.amount) : "Missing amount",
    treatment ? `Treatment: ${treatment}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function formatOverage(overage: OverageTerm) {
  const category =
    overage.category === "other"
      ? overage.categoryOther || "Other"
      : labelize(overage.category);
  const treatment = labelize(overage.treatment);
  const shared =
    overage.treatment === "shared_percentage" && overage.sharedPercentage != null
      ? ` ${overage.sharedPercentage}%`
      : "";
  return [category || "Missing category", treatment ? `${treatment}${shared}` : null]
    .filter(Boolean)
    .join(" · ");
}

export function formatConditional(conditional: ConditionalTerm) {
  const type =
    conditional.type === "other"
      ? conditional.typeOther || "Other"
      : labelize(conditional.type);
  return [
    type || "Missing type",
    labelize(conditional.trigger),
    conditional.triggerValue != null
      ? String(conditional.triggerValue)
      : null,
    labelize(conditional.payoutEffectType),
    conditional.payoutEffectValue != null
      ? String(conditional.payoutEffectValue)
      : null,
    conditional.stacks ? "stacks" : "does not stack",
    conditional.label,
  ]
    .filter(Boolean)
    .join(" · ");
}

function labelize(value: string | null | undefined) {
  if (!value) return "";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function randomId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function numberOrNull(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringOrNull(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function isMarketingTreatment(
  value: unknown,
): value is MarketingRecoupTreatment {
  return MARKETING_RECOUP_OPTIONS.some((option) => option.value === value);
}

function isOverageTreatment(value: unknown): value is OverageTreatment {
  return OVERAGE_OPTIONS.some((option) => option.value === value);
}

function isPriorAdvanceTreatment(
  value: unknown,
): value is PriorAdvanceTreatment {
  return PRIOR_ADVANCE_OPTIONS.some((option) => option.value === value);
}

function isApprovalStatus(value: unknown): value is ApprovalStatus {
  return value === "not_sent" || value === "sent" || value === "approved";
}

function isCapCategory(value: unknown): value is CapCategory {
  return (
    value === "general_expense" ||
    value === "hospitality" ||
    value === "marketing" ||
    value === "production" ||
    value === "other"
  );
}

function isDeductionType(value: unknown): value is DeductionType {
  return (
    value === "marketing_recoup" ||
    value === "production_recoup" ||
    value === "prior_advance" ||
    value === "other"
  );
}

function isDeductionTreatment(value: unknown): value is DeductionTreatment {
  return (
    value === "inside_cap" ||
    value === "outside_cap" ||
    value === "deducted_from_gross" ||
    value === "deducted_from_net" ||
    value === "deducted_from_artist_share" ||
    value === "other"
  );
}

function isOverageCategory(value: unknown): value is OverageCategory {
  return (
    value === "hospitality" ||
    value === "production" ||
    value === "marketing" ||
    value === "other"
  );
}

function isOverageTreatmentV2(value: unknown): value is OverageTreatmentV2 {
  return (
    value === "venue_absorbs" ||
    value === "artist_pays" ||
    value === "shared_percentage"
  );
}

function isConditionalType(value: unknown): value is ConditionalType {
  return (
    value === "sellout_bonus" ||
    value === "gross_threshold_bonus" ||
    value === "walkout" ||
    value === "ratchet" ||
    value === "other"
  );
}

function isConditionalTrigger(value: unknown): value is ConditionalTrigger {
  return (
    value === "sellout" ||
    value === "gross_threshold" ||
    value === "net_threshold" ||
    value === "capacity_percent" ||
    value === "breakeven"
  );
}

function isPayoutEffectType(value: unknown): value is PayoutEffectType {
  return (
    value === "flat_bonus" ||
    value === "percentage_bonus" ||
    value === "percentage_change" ||
    value === "artist_share"
  );
}
