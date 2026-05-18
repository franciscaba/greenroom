"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deals } from "@/db/schema";
import {
  type CapTerm,
  type ConditionalTerm,
  type DeductionTerm,
  type OverageTerm,
  parseSettlementTerms,
  serializeSettlementTerms,
  type SettlementTerms,
} from "@/lib/settlementTerms";

export async function saveDealInputs(formData: FormData) {
  const showId = String(formData.get("showId") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  const dealType = String(formData.get("dealType") ?? "");
  const percentageBasis = nullable(formData.get("percentageBasis"));

  const terms: SettlementTerms = {
    marketingRecoupTreatment: null,
    hospitalityOverageTreatment: null,
    productionOverageTreatment: null,
    priorAdvanceTreatment: null,
    approvalStatus: "not_sent",
    approvedAt: null,
    caps: parseJsonField<CapTerm[]>(formData.get("capsJson"), []),
    deductions: parseJsonField<DeductionTerm[]>(
      formData.get("deductionsJson"),
      [],
    ),
    overages: parseJsonField<OverageTerm[]>(formData.get("overagesJson"), []),
    conditionals: parseJsonField<ConditionalTerm[]>(
      formData.get("conditionalsJson"),
      [],
    ),
    otherTerms: nullable(formData.get("otherTerms")),
  };

  if (!showId || !dealId) {
    throw new Error("Missing deal identifier.");
  }

  await db
    .update(deals)
    .set({
      dealType: asDealType(dealType),
      guaranteeAmount: parseOptionalNumber(formData.get("guaranteeAmount")),
      percentage: parsePercentage(formData.get("percentage")),
      percentageBasis: asPercentageBasis(percentageBasis),
      expenseCap: findCapAmount(terms.caps, "general_expense"),
      hospitalityCap: findCapAmount(terms.caps, "hospitality"),
      dealNotesFreetext: terms.otherTerms,
      settlementTermsJson: serializeSettlementTerms(terms),
    })
    .where(eq(deals.id, dealId));

  revalidateDealPaths(showId);
}

export const saveSettlementTerms = saveDealInputs;

export async function unlockDealInputs(formData: FormData) {
  const showId = String(formData.get("showId") ?? "");
  const dealId = String(formData.get("dealId") ?? "");

  if (!showId || !dealId) {
    throw new Error("Missing deal identifier.");
  }

  const terms = await loadTerms(dealId);
  await updateTerms(dealId, {
    ...terms,
    approvalStatus: "not_sent",
    approvedAt: null,
  });
  revalidateDealPaths(showId);
}

export async function sendApprovalEmail(formData: FormData) {
  const showId = String(formData.get("showId") ?? "");
  const dealId = String(formData.get("dealId") ?? "");

  if (!showId || !dealId) {
    throw new Error("Missing deal identifier.");
  }

  const terms = await loadTerms(dealId);
  await updateTerms(dealId, { ...terms, approvalStatus: "sent", approvedAt: null });
  revalidateDealPaths(showId);
}

export async function confirmAsAgent(formData: FormData) {
  const showId = String(formData.get("showId") ?? "");
  const dealId = String(formData.get("dealId") ?? "");

  if (!showId || !dealId) {
    throw new Error("Missing deal identifier.");
  }

  const terms = await loadTerms(dealId);
  await updateTerms(dealId, {
    ...terms,
    approvalStatus: "approved",
    approvedAt: new Date().toISOString(),
  });
  revalidateDealPaths(showId);
}

async function loadTerms(dealId: string): Promise<SettlementTerms> {
  const row = await db.query.deals.findFirst({
    where: eq(deals.id, dealId),
  });

  if (!row) {
    throw new Error("Deal not found.");
  }

  return parseSettlementTerms(row);
}

async function updateTerms(dealId: string, terms: SettlementTerms) {
  await db
    .update(deals)
    .set({ settlementTermsJson: serializeSettlementTerms(terms) })
    .where(eq(deals.id, dealId));
}

function revalidateDealPaths(showId: string) {
  revalidatePath(`/shows/${showId}`);
  revalidatePath(`/shows/${showId}/risk-review`);
  revalidatePath(`/shows/${showId}/assumption-preview`);
  revalidatePath(`/shows/${showId}/settle`);
}

function nullable(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "");
  return stringValue.length > 0 ? stringValue : null;
}

function parseOptionalNumber(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  if (!stringValue) return null;
  const parsed = Number(stringValue);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseJsonField<T>(value: FormDataEntryValue | null, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function findCapAmount(caps: CapTerm[], category: CapTerm["category"]) {
  return caps.find((cap) => cap.category === category)?.amount ?? null;
}

function parsePercentage(value: FormDataEntryValue | null) {
  const parsed = parseOptionalNumber(value);
  if (parsed == null) return null;
  return parsed > 1 ? parsed / 100 : parsed;
}

function asDealType(value: string) {
  if (
    value === "flat" ||
    value === "percentage_of_gross" ||
    value === "percentage_of_net" ||
    value === "vs" ||
    value === "door"
  ) {
    return value;
  }
  return "vs";
}

function asPercentageBasis(value: string | null) {
  if (value === "gross" || value === "net") return value;
  return null;
}
