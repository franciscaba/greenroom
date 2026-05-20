import type { Bonus, Deal } from "@/db/schema";
import { parseBonuses } from "@/lib/dealMath";
import { formatMoney } from "@/lib/format";

export type ApprovalStatus = "not_sent" | "sent" | "approved";

export type ApprovalActorRole = "booker" | "agent" | "system";

export type ApprovalEvent = {
  id: string;
  status: ApprovalStatus;
  at: string;
  actorName: string;
  actorEmail: string | null;
  actorRole: ApprovalActorRole;
};

export type CapCategory =
  | "general_expense"
  | "hospitality"
  | "marketing"
  | "production"
  | "backline"
  | "other";

export type CapOverageTreatment =
  | "venue_absorbs"
  | "artist_pays"
  | "shared"
  | "requires_approval";

export type DeductionType =
  | "marketing_recoup"
  | "production_overage"
  | "hospitality_overage"
  | "backline_overage"
  | "prior_advance"
  | "other";

export type DeductionCapTreatment =
  | "inside_cap"
  | "outside_cap"
  | "not_applicable";

export type DeductionBasis =
  | "gross"
  | "net"
  | "artist_share"
  | "venue_share";

export type ConditionalType =
  | "sellout_bonus"
  | "gross_threshold_bonus"
  | "net_threshold_bonus"
  | "walkout"
  | "ratchet"
  | "other";

export type ConditionalTrigger =
  | "sellout"
  | "gross"
  | "net"
  | "capacity_percent"
  | "breakeven"
  | "attendance"
  | "other";

export type PayoutEffectType =
  | "flat_bonus"
  | "percentage_changes_to"
  | "artist_gets_percent_above_threshold"
  | "artist_gets_all_above_threshold"
  | "other";

export type CapTerm = {
  id: string;
  category: CapCategory | null;
  categoryOther?: string | null;
  amount: number | null;
  overageTreatment: CapOverageTreatment | null;
  sharedPercentage: number | null;
};

export type DeductionTerm = {
  id: string;
  type: DeductionType | null;
  typeOther?: string | null;
  amount: number | null;
  capTreatment: DeductionCapTreatment | null;
  deductionBasis: DeductionBasis | null;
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
  approvalStatus: ApprovalStatus;
  approvedAt: string | null;
  approvedByName: string | null;
  approvedByEmail: string | null;
  approvalEvents: ApprovalEvent[];
  conditionalsReviewed: boolean;
  caps: CapTerm[];
  deductions: DeductionTerm[];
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

type LegacyOverage = {
  id?: string;
  category?: unknown;
  categoryOther?: unknown;
  treatment?: unknown;
  sharedPercentage?: unknown;
};

const EMAIL_CAP_CATEGORIES: { value: CapCategory; label: string }[] = [
  { value: "general_expense", label: "General expense" },
  { value: "hospitality", label: "Hospitality" },
  { value: "marketing", label: "Marketing" },
  { value: "production", label: "Production" },
  { value: "backline", label: "Backline" },
];

const EMAIL_DEDUCTION_TYPES: { value: DeductionType; label: string }[] = [
  { value: "marketing_recoup", label: "Marketing recoup" },
  { value: "production_overage", label: "Production overage" },
  { value: "hospitality_overage", label: "Hospitality overage" },
  { value: "backline_overage", label: "Backline overage" },
  { value: "prior_advance", label: "Prior advance" },
];

const TERMS_DEAL_TYPES = new Set(["vs", "percentage_of_net"]);

const EMPTY_TERMS: SettlementTerms = {
  approvalStatus: "not_sent",
  approvedAt: null,
  approvedByName: null,
  approvedByEmail: null,
  approvalEvents: [],
  conditionalsReviewed: false,
  caps: [],
  deductions: [],
  conditionals: [],
  otherTerms: null,
};

export const DEFAULT_REVIEWED_TERMS: SettlementTerms = {
  approvalStatus: "not_sent",
  approvedAt: null,
  approvedByName: null,
  approvedByEmail: null,
  approvalEvents: [],
  conditionalsReviewed: false,
  caps: [],
  deductions: [],
  conditionals: [],
  otherTerms: null,
};

export function isSettlementTermsDeal(deal: Deal | null) {
  return !!deal && TERMS_DEAL_TYPES.has(deal.dealType);
}

export function parseSettlementTerms(deal: Deal | null): SettlementTerms {
  if (!deal?.settlementTermsJson) return withDerivedTerms(deal, { ...EMPTY_TERMS });

  try {
    const parsed = JSON.parse(deal.settlementTermsJson) as Record<string, unknown>;
    const caps = Array.isArray(parsed.caps)
      ? parsed.caps.map((cap) => normalizeCap(cap as Partial<CapTerm>))
      : [];
    const legacyOverages = Array.isArray(parsed.overages)
      ? parsed.overages.map((overage) => normalizeLegacyOverage(overage as LegacyOverage))
      : [];
    const approvedAt =
      typeof parsed.approvedAt === "string" && parsed.approvedAt.length > 0
        ? parsed.approvedAt
        : null;
    const approvedByName = stringOrNull(parsed.approvedByName);
    const approvedByEmail = stringOrNull(parsed.approvedByEmail);
    const approvalEvents = Array.isArray(parsed.approvalEvents)
      ? parsed.approvalEvents
          .map(normalizeApprovalEvent)
          .filter((event): event is ApprovalEvent => event !== null)
      : [];

    return withDerivedTerms(deal, {
      approvalStatus: isApprovalStatus(parsed.approvalStatus)
        ? parsed.approvalStatus
        : "not_sent",
      approvedAt,
      approvedByName,
      approvedByEmail,
      approvalEvents:
        approvalEvents.length > 0 || !approvedAt
          ? approvalEvents
          : [
              {
                id: "approval_event_legacy_approved",
                status: "approved",
                at: approvedAt,
                actorName: approvedByName ?? "Agent",
                actorEmail: approvedByEmail,
                actorRole: "agent",
              },
            ],
      conditionalsReviewed:
        parsed.conditionalsReviewed === true || Array.isArray(parsed.conditionals),
      caps: mergeLegacyOverages(caps, legacyOverages),
      deductions: Array.isArray(parsed.deductions)
        ? parsed.deductions.map((deduction) =>
            normalizeDeduction(deduction as Partial<DeductionTerm>),
          )
        : [],
      conditionals: Array.isArray(parsed.conditionals)
        ? parsed.conditionals.map((conditional) =>
            normalizeConditional(conditional as Partial<ConditionalTerm>),
          )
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
  return JSON.stringify({
    approvalStatus: terms.approvalStatus,
    approvedAt: terms.approvedAt,
    approvedByName: terms.approvedByName,
    approvedByEmail: terms.approvedByEmail,
    approvalEvents: terms.approvalEvents
      .map(normalizeApprovalEvent)
      .filter((event): event is ApprovalEvent => event !== null),
    conditionalsReviewed: terms.conditionalsReviewed,
    caps: terms.caps.map(normalizeCap),
    deductions: terms.deductions.map(normalizeDeduction),
    conditionals: terms.conditionals.map(normalizeConditional),
    otherTerms: terms.otherTerms,
  });
}

export function computeTermsStatus(
  deal: Deal | null,
  terms: SettlementTerms,
): TermsStatusSummary {
  if (!isSettlementTermsDeal(deal)) {
    return {
      state: "not_in_scope",
      label: "Not in scope",
      description: "Deal Terms Approval applies to Vs and % Net deals.",
      missingCount: 0,
      needsAgentCount: 0,
      completedCount: 0,
      totalCount: 0,
    };
  }

  const inputStatuses = getDealInputStatuses(deal).filter(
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
      description: `${missingCount} core deal term${missingCount === 1 ? "" : "s"} need${missingCount === 1 ? "s" : ""} a reviewed value. Optional warnings can still be sent for agent clarification.`,
      missingCount,
      needsAgentCount,
      completedCount,
      totalCount: inputStatuses.length,
    };
  }

  if (needsAgentCount > 0) {
    return {
      state: "needs_agent_confirmation",
      label: "Requires approval",
      description: `${needsAgentCount} deal term${needsAgentCount === 1 ? "" : "s"} still need${needsAgentCount === 1 ? "s" : ""} agent confirmation before the deal can be approved.`,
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
        "The deal terms are complete and the agent has confirmed the approval email.",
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

export function getDealInputStatuses(deal: Deal | null): DealInputStatus[] {
  if (!deal) return [];

  return [
    {
      label: "Deal type",
      value: deal.dealType || "Missing",
      state: deal.dealType ? "complete" : "missing",
    },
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
  ];
}

export function buildTermsSummary(deal: Deal, terms: SettlementTerms) {
  const intro =
    deal.dealType === "vs"
      ? `${formatMoney(deal.guaranteeAmount)} guarantee vs ${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}, whichever is greater.`
      : `${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}.`;

  return [
    intro,
    terms.caps.length > 0
      ? `Caps & overage: ${terms.caps.map(formatCap).join("; ")}.`
      : null,
    terms.deductions.length > 0
      ? `Deductions/recoups: ${terms.deductions.map(formatDeduction).join("; ")}.`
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
  const greeting = agentName ? `Hi ${agentName},` : "Hi,";
  const capMissingCategories = missingEmailCategories(
    EMAIL_CAP_CATEGORIES,
    terms.caps,
    "category",
  );
  const deductionMissingCategories = missingEmailCategories(
    EMAIL_DEDUCTION_TYPES,
    terms.deductions,
    "type",
  );
  const capConfirmations = getCapConfirmationQuestions(terms.caps);
  const deductionConfirmations = getDeductionConfirmationQuestions(
    terms.deductions,
  );
  const conditionalConfirmations = getConditionalConfirmationQuestions(
    terms.conditionals,
  );

  return [
    `Subject: Approval requested: ${artistName} deal terms`,
    "",
    greeting,
    "",
    `Before show night, I want to confirm the payout-impacting deal terms for ${artistName} at ${venueName} on ${showDate}.`,
    "",
    "Core deal:",
    `- Deal: ${deal.dealType === "vs" ? `${formatMoney(deal.guaranteeAmount)} vs ` : ""}${formatPercentage(deal)} of ${deal.percentageBasis ?? "net"}`,
    "",
    "Caps & overage:",
    ...sectionLines(
      terms.caps.map(formatEmailCap),
      capMissingCategories,
      capConfirmations,
      "No cap category listed for",
    ),
    "",
    "Deductions / recoups:",
    ...sectionLines(
      terms.deductions.map(formatEmailDeduction),
      deductionMissingCategories,
      deductionConfirmations,
      "No deduction / recoup listed for",
    ),
    "",
    "Conditionals:",
    ...sectionLines(
      terms.conditionals.map(formatEmailConditional),
      [],
      conditionalConfirmations,
      null,
    ),
    "",
    "Other notes:",
    terms.otherTerms ? `- ${terms.otherTerms}` : "- No other notes listed",
    "",
    "Please confirm these inputs or reply with corrections before settlement.",
    "",
    "Thanks,",
    "Mariana",
  ]
    .filter((line) => line != null)
    .join("\n");
}

function sectionLines(
  listed: string[],
  missingCategories: string[],
  confirmations: string[],
  missingCategoryLabel: string | null = "No category listed for",
) {
  return [
    ...(listed.length > 0 ? listed : ["- No terms listed"]),
    missingCategoryLabel
      ? missingCategories.length > 0
        ? `- **${missingCategoryLabel.toUpperCase()}: ${missingCategories.join(", ")}**`
        : "- All standard categories are listed"
      : null,
    confirmations.length > 0 ? "- **NEEDS CONFIRMATION:**" : null,
    ...confirmations.map((question) => `  - ${question}`),
  ].filter((line): line is string => line != null);
}

function formatEmailCap(cap: CapTerm) {
  const category = capLabel(cap);
  const amount = cap.amount != null ? formatMoney(cap.amount) : "amount not listed";
  return `- ${category} cap: ${amount}; ${formatEmailCapOverage(cap)}`;
}

function formatEmailCapOverage(cap: CapTerm) {
  if (!cap.overageTreatment) return "who pays costs above the cap is not confirmed";
  if (cap.overageTreatment === "shared") {
    return cap.sharedPercentage != null
      ? `costs above the cap are shared ${cap.sharedPercentage}%`
      : "costs above the cap are shared, but the percentage is not confirmed";
  }
  return `costs above the cap: ${labelize(cap.overageTreatment).toLowerCase()}`;
}

function formatEmailDeduction(deduction: DeductionTerm) {
  const amount =
    deduction.amount != null ? formatMoney(deduction.amount) : "amount not listed";
  const capPlacement = deduction.capTreatment
    ? labelize(deduction.capTreatment).toLowerCase()
    : "cap placement not confirmed";
  const basis = deduction.deductionBasis
    ? labelize(deduction.deductionBasis).toLowerCase()
    : "deduction point not confirmed";
  return `- ${deductionLabel(deduction)}: ${amount}; ${capPlacement}; deducted from ${basis}`;
}

function formatEmailConditional(conditional: ConditionalTerm) {
  const trigger = conditional.trigger
    ? `trigger ${labelize(conditional.trigger).toLowerCase()}`
    : "trigger not confirmed";
  const payout = conditional.payoutEffectType
    ? labelize(conditional.payoutEffectType).toLowerCase()
    : "payout effect not confirmed";
  const payoutValue =
    conditional.payoutEffectValue != null
      ? ` ${conditional.payoutEffectValue}`
      : "";
  return `- ${conditionalLabel(conditional)}: ${trigger}; payout ${payout}${payoutValue}`;
}

function getCapConfirmationQuestions(caps: CapTerm[]) {
  return caps.flatMap((cap) => {
    const label = capLabel(cap);
    if (!cap.overageTreatment) {
      return [`For ${label}, who pays costs above the cap?`];
    }
    if (cap.overageTreatment === "shared" && cap.sharedPercentage == null) {
      return [`For ${label}, what percentage is shared above the cap?`];
    }
    return [];
  });
}

function getDeductionConfirmationQuestions(deductions: DeductionTerm[]) {
  return deductions.flatMap((deduction) => {
    const label = deductionLabel(deduction);
    return [
      !deduction.capTreatment
        ? `For ${label}, is it inside the cap, outside the cap, or not applicable?`
        : null,
      !deduction.deductionBasis
        ? `For ${label}, should it be deducted from gross, net, artist share, or venue share?`
        : null,
    ].filter((question): question is string => question != null);
  });
}

function getConditionalConfirmationQuestions(conditionals: ConditionalTerm[]) {
  return conditionals.flatMap((conditional) => {
    const label = conditionalLabel(conditional);
    return [
      !conditional.trigger ? `For ${label}, what triggers the payout?` : null,
      !conditional.payoutEffectType
        ? `For ${label}, how does it affect payout?`
        : null,
      conditional.payoutEffectValue == null
        ? `For ${label}, what is the payout value?`
        : null,
    ].filter((question): question is string => question != null);
  });
}

function missingEmailCategories<T extends { value: string; label: string }>(
  options: T[],
  items: unknown[],
  key: "category" | "type",
) {
  const saved = new Set(
    items
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const value = (item as Record<string, unknown>)[key];
        return typeof value === "string" ? value : null;
      })
      .filter(Boolean),
  );
  return options
    .filter((option) => !saved.has(option.value))
    .map((option) => option.label);
}

function capLabel(cap: CapTerm) {
  return cap.category === "other"
    ? cap.categoryOther || "Other"
    : labelize(cap.category) || "Unlisted";
}

function deductionLabel(deduction: DeductionTerm) {
  return deduction.type === "other"
    ? deduction.typeOther || "Other"
    : labelize(deduction.type) || "Unlisted";
}

function conditionalLabel(conditional: ConditionalTerm) {
  return conditional.type === "other"
    ? conditional.typeOther || "Other"
    : labelize(conditional.type) || "Unlisted";
}

function formatPercentage(deal: Deal) {
  return deal.percentage != null
    ? `${Math.round(deal.percentage * 100)}%`
    : "the agreed percentage";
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
      overageTreatment: null,
      sharedPercentage: null,
    });
  }
  if (!hasHospitalityCap && deal.hospitalityCap != null) {
    caps.push({
      id: "cap_hospitality",
      category: "hospitality",
      amount: deal.hospitalityCap,
      overageTreatment: null,
      sharedPercentage: null,
    });
  }

  const conditionals = terms.conditionalsReviewed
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
      trigger: "gross",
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
    trigger: "gross",
    triggerValue: bonus.tiers[0]?.from ?? null,
    payoutEffectType: "percentage_changes_to",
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
    overageTreatment: isCapOverageTreatment(value.overageTreatment)
      ? value.overageTreatment
      : null,
    sharedPercentage: numberOrNull(value.sharedPercentage),
  };
}

function normalizeDeduction(value: Partial<DeductionTerm> & Record<string, unknown>): DeductionTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("deduction"),
    type: normalizeDeductionType(value.type),
    typeOther: stringOrNull(value.typeOther),
    amount: numberOrNull(value.amount),
    capTreatment: normalizeCapTreatment(value.capTreatment ?? value.treatment),
    deductionBasis: normalizeDeductionBasis(value.deductionBasis ?? value.treatment),
  };
}

function normalizeConditional(value: Partial<ConditionalTerm>): ConditionalTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("conditional"),
    type: isConditionalType(value.type) ? value.type : null,
    typeOther: stringOrNull(value.typeOther),
    trigger: normalizeConditionalTrigger(value.trigger),
    triggerValue: numberOrNull(value.triggerValue),
    payoutEffectType: normalizePayoutEffectType(value.payoutEffectType),
    payoutEffectValue: numberOrNull(value.payoutEffectValue),
    stacks: value.stacks === true,
    label: stringOrNull(value.label),
  };
}

function normalizeApprovalEvent(value: unknown): ApprovalEvent | null {
  if (!value || typeof value !== "object") return null;
  const event = value as Record<string, unknown>;
  const status = event.status;
  const at = event.at;
  const actorName = event.actorName;
  if (!isApprovalStatus(status)) return null;
  if (typeof at !== "string" || at.length === 0) return null;
  if (typeof actorName !== "string" || actorName.length === 0) return null;

  return {
    id: typeof event.id === "string" ? event.id : randomId("approval_event"),
    status,
    at,
    actorName,
    actorEmail: stringOrNull(event.actorEmail),
    actorRole: isApprovalActorRole(event.actorRole)
      ? event.actorRole
      : "system",
  };
}

function normalizeLegacyOverage(value: LegacyOverage): CapTerm {
  return {
    id: typeof value.id === "string" ? value.id : randomId("cap"),
    category: isCapCategory(value.category) ? value.category : null,
    categoryOther: stringOrNull(value.categoryOther),
    amount: null,
    overageTreatment: normalizeLegacyOverageTreatment(value.treatment),
    sharedPercentage: numberOrNull(value.sharedPercentage),
  };
}

function mergeLegacyOverages(caps: CapTerm[], legacyOverages: CapTerm[]) {
  if (legacyOverages.length === 0) return caps;
  const merged = [...caps];

  for (const legacy of legacyOverages) {
    if (!legacy.category) continue;
    const existing = merged.find((cap) => cap.category === legacy.category);
    if (existing) {
      existing.overageTreatment =
        existing.overageTreatment ?? legacy.overageTreatment;
      existing.sharedPercentage =
        existing.sharedPercentage ?? legacy.sharedPercentage;
    } else {
      merged.push(legacy);
    }
  }

  return merged;
}

export function formatCap(cap: CapTerm) {
  const category =
    cap.category === "other" ? cap.categoryOther || "Other" : labelize(cap.category);
  const overage = formatCapOverage(cap);
  return [
    category || "Missing category",
    cap.amount != null ? formatMoney(cap.amount) : "Missing amount",
    overage,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function formatDeduction(deduction: DeductionTerm) {
  const type =
    deduction.type === "other"
      ? deduction.typeOther || "Other"
      : labelize(deduction.type);
  return [
    type || "Missing type",
    deduction.amount != null ? formatMoney(deduction.amount) : "Missing amount",
    `Cap: ${deduction.capTreatment ? labelize(deduction.capTreatment) : "Missing input"}`,
    `Basis: ${deduction.deductionBasis ? labelize(deduction.deductionBasis) : "Missing input"}`,
  ]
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
    conditional.trigger ? `Trigger: ${labelize(conditional.trigger)}` : "Trigger: Missing input",
    conditional.triggerValue != null
      ? `Value: ${conditional.triggerValue}`
      : null,
    conditional.payoutEffectType
      ? `Payout: ${labelize(conditional.payoutEffectType)}`
      : "Payout: Missing input",
    conditional.payoutEffectValue != null
      ? `Payout value: ${conditional.payoutEffectValue}`
      : null,
    conditional.stacks ? "stacks" : "does not stack",
    conditional.label,
  ]
    .filter(Boolean)
    .join(" · ");
}

function formatCapOverage(cap: CapTerm) {
  if (!cap.overageTreatment) return "Overage: Missing input";
  if (cap.overageTreatment === "shared") {
    return cap.sharedPercentage != null
      ? `Overage: Shared ${cap.sharedPercentage}%`
      : "Overage: Shared percentage missing";
  }
  return `Overage: ${labelize(cap.overageTreatment)}`;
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

function isApprovalStatus(value: unknown): value is ApprovalStatus {
  return value === "not_sent" || value === "sent" || value === "approved";
}

function isApprovalActorRole(value: unknown): value is ApprovalActorRole {
  return value === "booker" || value === "agent" || value === "system";
}

function isCapCategory(value: unknown): value is CapCategory {
  return (
    value === "general_expense" ||
    value === "hospitality" ||
    value === "marketing" ||
    value === "production" ||
    value === "backline" ||
    value === "other"
  );
}

function isCapOverageTreatment(value: unknown): value is CapOverageTreatment {
  return (
    value === "venue_absorbs" ||
    value === "artist_pays" ||
    value === "shared" ||
    value === "requires_approval"
  );
}

function normalizeLegacyOverageTreatment(value: unknown): CapOverageTreatment | null {
  if (isCapOverageTreatment(value)) return value;
  if (value === "shared_percentage") return "shared";
  return null;
}

function normalizeDeductionType(value: unknown): DeductionType | null {
  if (isDeductionType(value)) return value;
  if (value === "production_recoup") return "production_overage";
  return null;
}

function isDeductionType(value: unknown): value is DeductionType {
  return (
    value === "marketing_recoup" ||
    value === "production_overage" ||
    value === "hospitality_overage" ||
    value === "backline_overage" ||
    value === "prior_advance" ||
    value === "other"
  );
}

function normalizeCapTreatment(value: unknown): DeductionCapTreatment | null {
  if (
    value === "inside_cap" ||
    value === "outside_cap" ||
    value === "not_applicable"
  ) {
    return value;
  }
  return null;
}

function normalizeDeductionBasis(value: unknown): DeductionBasis | null {
  if (
    value === "gross" ||
    value === "net" ||
    value === "artist_share" ||
    value === "venue_share"
  ) {
    return value;
  }
  if (value === "deducted_from_gross") return "gross";
  if (value === "deducted_from_net") return "net";
  if (value === "deducted_from_artist_share") return "artist_share";
  return null;
}

function isConditionalType(value: unknown): value is ConditionalType {
  return (
    value === "sellout_bonus" ||
    value === "gross_threshold_bonus" ||
    value === "net_threshold_bonus" ||
    value === "walkout" ||
    value === "ratchet" ||
    value === "other"
  );
}

function normalizeConditionalTrigger(value: unknown): ConditionalTrigger | null {
  if (
    value === "sellout" ||
    value === "gross" ||
    value === "net" ||
    value === "capacity_percent" ||
    value === "breakeven" ||
    value === "attendance" ||
    value === "other"
  ) {
    return value;
  }
  if (value === "gross_threshold") return "gross";
  if (value === "net_threshold") return "net";
  return null;
}

function normalizePayoutEffectType(value: unknown): PayoutEffectType | null {
  if (
    value === "flat_bonus" ||
    value === "percentage_changes_to" ||
    value === "artist_gets_percent_above_threshold" ||
    value === "artist_gets_all_above_threshold" ||
    value === "other"
  ) {
    return value;
  }
  if (value === "percentage_change") return "percentage_changes_to";
  if (value === "percentage_bonus") return "artist_gets_percent_above_threshold";
  if (value === "artist_share") return "artist_gets_all_above_threshold";
  return null;
}
