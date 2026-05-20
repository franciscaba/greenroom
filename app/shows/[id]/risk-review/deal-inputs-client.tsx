"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Lock,
  Mail,
  Plus,
  Trash2,
} from "lucide-react";
import type { Deal } from "@/db/schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PlainBadge } from "@/components/ui/badge";
import {
  buildApprovalEmail,
  buildTermsSummary,
  computeTermsStatus,
  formatCap,
  formatConditional,
  formatDeduction,
  getApprovalStatusLabel,
  type CapOverageTreatment,
  type CapCategory,
  type CapTerm,
  type ConditionalTerm,
  type ConditionalTrigger,
  type ConditionalType,
  type DeductionBasis,
  type DeductionCapTreatment,
  type DeductionTerm,
  type DeductionType,
  type PayoutEffectType,
  type SettlementTerms,
  type TermsStatusSummary,
} from "@/lib/settlementTerms";
import { formatShowDateFull } from "@/lib/format";
import {
  confirmAsAgent,
  saveDealInputs,
  sendApprovalEmail,
  unlockDealInputs,
} from "./actions";

type AgentSnapshot = {
  name: string | null;
  email: string | null;
};

type ShowSnapshot = {
  id: string;
  date: string;
};

type ArtistSnapshot = {
  name: string | null;
};

type ModalState =
  | { kind: "cap"; index: number | null; value: CapTerm }
  | { kind: "deduction"; index: number | null; value: DeductionTerm }
  | { kind: "conditional"; index: number | null; value: ConditionalTerm }
  | { kind: "email" }
  | { kind: "unlock" }
  | null;

const CAP_OPTIONS: { value: CapCategory; label: string }[] = [
  { value: "general_expense", label: "General expense" },
  { value: "hospitality", label: "Hospitality" },
  { value: "marketing", label: "Marketing" },
  { value: "production", label: "Production" },
  { value: "backline", label: "Backline" },
  { value: "other", label: "Other" },
];
const CAP_WARNING_OPTIONS = CAP_OPTIONS.filter((option) => option.value !== "other");

const CAP_OVERAGE_TREATMENT_OPTIONS: {
  value: CapOverageTreatment;
  label: string;
}[] = [
  { value: "venue_absorbs", label: "Venue absorbs" },
  { value: "artist_pays", label: "Artist pays" },
  { value: "shared", label: "Shared" },
  { value: "requires_approval", label: "Requires approval" },
];

const DEDUCTION_TYPE_OPTIONS: { value: DeductionType; label: string }[] = [
  { value: "marketing_recoup", label: "Marketing recoup" },
  { value: "production_overage", label: "Production overage" },
  { value: "hospitality_overage", label: "Hospitality overage" },
  { value: "backline_overage", label: "Backline overage" },
  { value: "prior_advance", label: "Prior advance" },
  { value: "other", label: "Other" },
];
const DEDUCTION_WARNING_OPTIONS = DEDUCTION_TYPE_OPTIONS.filter(
  (option) => option.value !== "other",
);

const DEDUCTION_CAP_TREATMENT_OPTIONS: {
  value: DeductionCapTreatment;
  label: string;
}[] = [
  { value: "inside_cap", label: "Inside cap" },
  { value: "outside_cap", label: "Outside cap" },
  { value: "not_applicable", label: "Not applicable" },
];

const DEDUCTION_BASIS_OPTIONS: {
  value: DeductionBasis;
  label: string;
}[] = [
  { value: "gross", label: "Gross" },
  { value: "net", label: "Net" },
  { value: "artist_share", label: "Artist share" },
  { value: "venue_share", label: "Venue share" },
];

const CONDITIONAL_TYPE_OPTIONS: { value: ConditionalType; label: string }[] = [
  { value: "sellout_bonus", label: "Sellout bonus" },
  { value: "gross_threshold_bonus", label: "Gross threshold bonus" },
  { value: "net_threshold_bonus", label: "Net threshold bonus" },
  { value: "walkout", label: "Walkout" },
  { value: "ratchet", label: "Ratchet" },
  { value: "other", label: "Other" },
];

const TRIGGER_OPTIONS: { value: ConditionalTrigger; label: string }[] = [
  { value: "sellout", label: "Sellout" },
  { value: "gross", label: "Gross" },
  { value: "net", label: "Net" },
  { value: "capacity_percent", label: "Capacity %" },
  { value: "breakeven", label: "Breakeven" },
  { value: "attendance", label: "Attendance" },
  { value: "other", label: "Other" },
];

const PAYOUT_EFFECT_OPTIONS: { value: PayoutEffectType; label: string }[] = [
  { value: "flat_bonus", label: "Flat bonus" },
  { value: "percentage_changes_to", label: "Percentage changes to" },
  {
    value: "artist_gets_percent_above_threshold",
    label: "Artist gets % above threshold",
  },
  {
    value: "artist_gets_all_above_threshold",
    label: "Artist gets all above threshold",
  },
  { value: "other", label: "Other" },
];

export function DealInputsClient({
  show,
  artist,
  agent,
  venueName,
  deal,
  terms,
}: {
  show: ShowSnapshot;
  artist: ArtistSnapshot;
  agent: AgentSnapshot;
  venueName: string;
  deal: Deal;
  terms: SettlementTerms;
}) {
  const [caps, setCaps] = useState(terms.caps);
  const [deductions, setDeductions] = useState(terms.deductions);
  const [conditionals, setConditionals] = useState(terms.conditionals);
  const [otherTerms, setOtherTerms] = useState(terms.otherTerms ?? "");
  const [modal, setModal] = useState<ModalState>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const localTerms = useMemo<SettlementTerms>(
    () => ({
      ...terms,
      caps,
      deductions,
      conditionals,
      otherTerms: otherTerms || null,
    }),
    [caps, conditionals, deductions, otherTerms, terms],
  );
  const localSummary = computeTermsStatus(deal, localTerms);
  const locked = terms.approvalStatus === "approved";
  const canSend =
    localSummary.state !== "missing_terms" &&
    localSummary.state !== "not_in_scope" &&
    !locked;

  const scheduleAutoSave = () => {
    window.setTimeout(() => formRef.current?.requestSubmit(), 0);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Deal terms</CardTitle>
              <CardDescription>
                Edit the core economics and add negotiated caps, recoups,
                overage treatment, and conditional payout rules.
              </CardDescription>
            </div>
            <PlainBadge variant={statusVariant(localSummary)}>
              {localSummary.label}
            </PlainBadge>
          </CardHeader>
          <CardContent>
            <form ref={formRef} action={saveDealInputs} className="space-y-6">
              <input type="hidden" name="showId" value={show.id} />
              <input type="hidden" name="dealId" value={deal.id} />
              <input type="hidden" name="capsJson" value={JSON.stringify(caps)} />
              <input
                type="hidden"
                name="deductionsJson"
                value={JSON.stringify(deductions)}
              />
              <input
                type="hidden"
                name="conditionalsJson"
                value={JSON.stringify(conditionals)}
              />
              <input type="hidden" name="otherTerms" value={otherTerms} />

              <Section
                title="Core"
                description="The basic negotiated structure of the deal."
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField label="Deal type" required>
                    <select
                      name="dealType"
                      defaultValue={deal.dealType}
                      disabled={locked}
                      className={inputClass}
                    >
                      <option value="vs">Vs deal</option>
                      <option value="percentage_of_net">% of net</option>
                      <option value="percentage_of_gross">% of gross</option>
                      <option value="flat">Flat</option>
                      <option value="door">Door deal</option>
                    </select>
                  </InputField>
                  <InputField label="Guarantee" required={deal.dealType === "vs"}>
                    <NumberInput
                      name="guaranteeAmount"
                      defaultValue={deal.guaranteeAmount}
                      prefix="$"
                      disabled={locked}
                    />
                  </InputField>
                  <InputField label="Percentage" required>
                    <NumberInput
                      name="percentage"
                      defaultValue={
                        deal.percentage != null
                          ? Math.round(deal.percentage * 100)
                          : null
                      }
                      suffix="%"
                      disabled={locked}
                    />
                  </InputField>
                  <InputField label="Percentage basis" required>
                    <select
                      name="percentageBasis"
                      defaultValue={deal.percentageBasis ?? ""}
                      disabled={locked}
                      className={inputClass}
                    >
                      <option value="">Select basis</option>
                      <option value="gross">Gross</option>
                      <option value="net">Net</option>
                    </select>
                  </InputField>
                </div>
              </Section>

              <TermSection
                title="Caps & Overage"
                description="Defines negotiated caps and what happens if costs exceed them."
                locked={locked}
                empty={caps.length === 0}
                warning={getCapSectionWarning(caps)}
                missingCategories={missingLabels(
                  CAP_WARNING_OPTIONS,
                  caps,
                  "category",
                )}
                missingCategoryLabel="No cap category listed for"
                onAdd={() =>
                  setModal({
                    kind: "cap",
                    index: null,
                    value: emptyCap(),
                  })
                }
              >
                <TermCards
                  items={caps}
                  empty="No caps added."
                  formatter={formatCap}
                  locked={locked}
                  onEdit={(item, index) =>
                    setModal({ kind: "cap", index, value: item })
                  }
                  onDelete={(index) =>
                    {
                      setCaps(caps.filter((_, itemIndex) => itemIndex !== index));
                      scheduleAutoSave();
                    }
                  }
                />
              </TermSection>

              <TermSection
                title="Deductions / recoups"
                description="Defines amounts that may reduce gross, net, or artist share."
                locked={locked}
                empty={deductions.length === 0}
                warning={getDeductionSectionWarning(deductions)}
                missingCategories={missingLabels(
                  DEDUCTION_WARNING_OPTIONS,
                  deductions,
                  "type",
                )}
                missingCategoryLabel="No deduction / recoup listed for"
                onAdd={() =>
                  setModal({
                    kind: "deduction",
                    index: null,
                    value: emptyDeduction(),
                  })
                }
              >
                <TermCards
                  items={deductions}
                  empty="No deductions or recoups added."
                  formatter={formatDeduction}
                  locked={locked}
                  onEdit={(item, index) =>
                    setModal({ kind: "deduction", index, value: item })
                  }
                  onDelete={(index) =>
                    {
                      setDeductions(
                        deductions.filter((_, itemIndex) => itemIndex !== index),
                      );
                      scheduleAutoSave();
                    }
                  }
                />
              </TermSection>

              <TermSection
                title="Conditionals"
                description="Defines payout changes triggered by performance or show conditions."
                locked={locked}
                empty={conditionals.length === 0}
                warning={getConditionalSectionWarning(conditionals)}
                onAdd={() =>
                  setModal({
                    kind: "conditional",
                    index: null,
                    value: emptyConditional(),
                  })
                }
              >
                <TermCards
                  items={conditionals}
                  empty="No conditional payout rules added."
                  formatter={formatConditional}
                  locked={locked}
                  onEdit={(item, index) =>
                    setModal({ kind: "conditional", index, value: item })
                  }
                  onDelete={(index) =>
                    {
                      setConditionals(
                        conditionals.filter((_, itemIndex) => itemIndex !== index),
                      );
                      scheduleAutoSave();
                    }
                  }
                />
              </TermSection>

              <Section
                title="Other"
                description="Free text for anything that does not fit above."
                warning={
                  otherTerms.trim().length === 0 ? "Missing input" : undefined
                }
              >
                <textarea
                  disabled={locked}
                  value={otherTerms}
                  onChange={(event) => setOtherTerms(event.target.value)}
                  rows={4}
                  className={`${inputClass} h-auto py-2 leading-relaxed`}
                />
              </Section>

              <div className="flex items-center justify-between gap-4 border-t border-ink-100/80 pt-4">
                <p className="text-[12px] leading-relaxed text-ink-500">
                  Saving changes moves the deal back to Requires approval.
                </p>
                {locked ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setModal({ kind: "unlock" })}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock to edit
                  </Button>
                ) : (
                  <Button variant="brand" size="sm">
                    Save deal terms
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <ApprovalSnapshot
          show={show}
          agent={agent}
          artist={artist}
          deal={deal}
          terms={localTerms}
          summary={localSummary}
          canSend={canSend}
          onEmail={() => setModal({ kind: "email" })}
        />
      </div>

      {modal?.kind === "cap" && (
        <CapModal
          state={modal}
          existing={caps}
          onClose={() => setModal(null)}
          onSave={(value) => {
            setCaps(upsert(caps, modal.index, value));
            setModal(null);
            scheduleAutoSave();
          }}
        />
      )}
      {modal?.kind === "deduction" && (
        <DeductionModal
          state={modal}
          existing={deductions}
          onClose={() => setModal(null)}
          onSave={(value) => {
            setDeductions(upsert(deductions, modal.index, value));
            setModal(null);
            scheduleAutoSave();
          }}
        />
      )}
      {modal?.kind === "conditional" && (
        <ConditionalModal
          state={modal}
          existing={conditionals}
          onClose={() => setModal(null)}
          onSave={(value) => {
            setConditionals(upsert(conditionals, modal.index, value));
            setModal(null);
            scheduleAutoSave();
          }}
        />
      )}
      {modal?.kind === "email" && (
        <EmailModal
          show={show}
          artist={artist}
          agent={agent}
          venueName={venueName}
          deal={deal}
          terms={localTerms}
          summary={localSummary}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === "unlock" && (
        <UnlockModal showId={show.id} dealId={deal.id} onClose={() => setModal(null)} />
      )}
    </>
  );
}

function ApprovalSnapshot({
  show,
  agent,
  artist,
  deal,
  terms,
  summary,
  canSend,
  onEmail,
}: {
  show: ShowSnapshot;
  agent: AgentSnapshot;
  artist: ArtistSnapshot;
  deal: Deal;
  terms: SettlementTerms;
  summary: TermsStatusSummary;
  canSend: boolean;
  onEmail: () => void;
}) {
  const approvedBy =
    terms.approvedByName ??
    [...terms.approvalEvents]
      .reverse()
      .find((event) => event.status === "approved")?.actorName ??
    "—";

  return (
    <aside className="space-y-5">
      <Card accent={statusAccent(summary)}>
        <CardHeader>
          <div>
            <CardTitle>Approval snapshot</CardTitle>
            <CardDescription>{artist.name ?? "Artist"}</CardDescription>
          </div>
          <PlainBadge variant={approvalStatusVariant(terms.approvalStatus)}>
            {getApprovalStatusLabel(terms.approvalStatus)}
          </PlainBadge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <SnapshotMetric label="Complete" value={String(summary.completedCount)} />
            <SnapshotMetric label="Missing" value={String(summary.missingCount)} />
          </div>
          <div className="rounded-lg bg-canvas-soft p-3 ring-1 ring-ink-200/60">
            <div className="eyebrow mb-2 text-[10px] text-ink-500">
              Approval status
            </div>
            <div className="text-[13px] font-medium capitalize text-ink-900">
              {getApprovalStatusLabel(terms.approvalStatus)}
            </div>
            <div className="mt-1 text-[12px] text-ink-500">
              Approved at:{" "}
              <span className="font-mono tabular text-ink-800">
                {formatApprovalTimestamp(terms.approvedAt)}
              </span>
            </div>
            <div className="mt-1 text-[12px] text-ink-500">
              Approved by:{" "}
              <span className="text-ink-800">
                {approvedBy}
              </span>
            </div>
          </div>
          <ApprovalAuditLog terms={terms} />
          <div className="rounded-lg bg-canvas-soft p-3 ring-1 ring-ink-200/60">
            <div className="eyebrow mb-2 text-[10px] text-ink-500">Agent</div>
            <div className="text-[13px] font-medium text-ink-900">
              {agent.name ?? "No agent"}
            </div>
            <div className="mt-0.5 text-[12px] text-ink-500">
              {agent.email ?? "No email"}
            </div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-ink-600">
            {summary.description}
          </p>
          <Button
            type="button"
            variant="brand"
            className="w-full"
            disabled={!canSend || terms.approvalStatus === "approved"}
            onClick={onEmail}
          >
            <Mail className="h-4 w-4" />
            Send deal
          </Button>
          <div className="hidden">{buildTermsSummary(deal, terms)}</div>
          <input type="hidden" value={show.id} readOnly />
        </CardContent>
      </Card>
    </aside>
  );
}

function Section({
  title,
  description,
  warning,
  children,
}: {
  title: string;
  description: string;
  warning?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-ink-100/80 p-4">
      <div className="mb-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-ink-900">{title}</h2>
          {warning && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-800 ring-1 ring-amber-200/80">
              <AlertTriangle className="h-3 w-3" />
              {warning}
            </span>
          )}
        </div>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function TermSection({
  title,
  description,
  locked,
  empty,
  warning,
  missingCategories = [],
  missingCategoryLabel = "No category listed for",
  onAdd,
  children,
}: {
  title: string;
  description: string;
  locked: boolean;
  empty: boolean;
  warning?: string;
  missingCategories?: string[];
  missingCategoryLabel?: string;
  onAdd: () => void;
  children: React.ReactNode;
}) {
  return (
    <Section
      title={title}
      description={description}
      warning={empty ? "Missing input" : warning}
    >
      <div className="space-y-3">
        {missingCategories.length > 0 && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900 ring-1 ring-amber-200/80">
            <span className="font-semibold">{missingCategoryLabel}:</span>{" "}
            {missingCategories.join(", ")}
          </div>
        )}
        {children}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={locked}
          onClick={onAdd}
        >
          <Plus className="h-3.5 w-3.5" />
          Add {title.toLowerCase()}
        </Button>
      </div>
    </Section>
  );
}

function getCapSectionWarning(caps: CapTerm[]) {
  const hasMissingOverageTreatment = caps.some((cap) => !cap.overageTreatment);
  if (hasMissingOverageTreatment) return "Missing treatment";

  const hasMissingSharedPercentage = caps.some(
    (cap) => cap.overageTreatment === "shared" && cap.sharedPercentage == null,
  );
  if (hasMissingSharedPercentage) return "Missing input";

  return undefined;
}

function getDeductionSectionWarning(deductions: DeductionTerm[]) {
  const hasMissingTreatment = deductions.some(
    (deduction) => !deduction.capTreatment || !deduction.deductionBasis,
  );
  if (hasMissingTreatment) return "Missing treatment";

  return undefined;
}

function getConditionalSectionWarning(conditionals: ConditionalTerm[]) {
  const hasMissingInputs = conditionals.some(
    (conditional) =>
      !conditional.trigger ||
      !conditional.payoutEffectType ||
      conditional.payoutEffectValue == null,
  );
  if (hasMissingInputs) return "Missing input";

  return undefined;
}

function TermCards<T>({
  items,
  empty,
  formatter,
  locked,
  onEdit,
  onDelete,
}: {
  items: T[];
  empty: string;
  formatter: (item: T) => string;
  locked: boolean;
  onEdit: (item: T, index: number) => void;
  onDelete: (index: number) => void;
}) {
  if (items.length === 0) {
    return <div className="text-[12.5px] text-ink-400">{empty}</div>;
  }

  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-3 rounded-lg bg-canvas-soft p-3 ring-1 ring-ink-200/70"
        >
          <div className="text-[12.5px] leading-relaxed text-ink-800">
            {formatter(item)}
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-500 hover:bg-white hover:text-ink-900 disabled:opacity-40"
              disabled={locked}
              onClick={() => onEdit(item, index)}
              aria-label="Edit"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-500 hover:bg-white hover:text-rose-700 disabled:opacity-40"
              disabled={locked}
              onClick={() => onDelete(index)}
              aria-label="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function InputField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="eyebrow mb-2 block text-[10px] text-ink-500">
        {label}
        {required && (
          <span className="ml-1 text-rose-600" aria-label="required">
            *
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

function NumberInput({
  name,
  defaultValue,
  prefix,
  suffix,
  disabled,
  onChange,
}: {
  name?: string;
  defaultValue: number | null;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  onChange?: (value: number | null) => void;
}) {
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400">
          {prefix}
        </span>
      )}
      <input
        name={name}
        type="number"
        step="0.01"
        min="0"
        disabled={disabled}
        defaultValue={defaultValue ?? ""}
        onChange={
          onChange
            ? (event) =>
                onChange(
                  event.target.value ? Number(event.target.value) : null,
                )
            : undefined
        }
        className={`${inputClass} ${prefix ? "pl-7" : "pl-3"} ${suffix ? "pr-8" : "pr-3"}`}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400">
          {suffix}
        </span>
      )}
    </div>
  );
}

function CapModal({
  state,
  existing,
  onClose,
  onSave,
}: {
  state: Extract<ModalState, { kind: "cap" }>;
  existing: CapTerm[];
  onClose: () => void;
  onSave: (value: CapTerm) => void;
}) {
  const [value, setValue] = useState(state.value);
  const duplicate = hasDuplicate(existing, state.index, value.category);
  const valid = !!value.category && value.amount != null && !duplicate;

  return (
    <Modal
      title={state.index == null ? "Add cap" : "Edit cap"}
      description="Defines a negotiated cap and the overage treatment if costs exceed it."
      valid={valid}
      invalidMessage={
        duplicate
          ? "A cap with this category already exists."
          : "Fill the minimum fields before saving this card."
      }
      onClose={onClose}
      onSave={() => onSave(value)}
    >
      <SelectField
        label="Category"
        required
        value={value.category ?? ""}
        options={CAP_OPTIONS}
        onChange={(category) =>
          setValue({ ...value, category: category as CapCategory })
        }
      />
      {value.category === "other" && (
        <TextInput
          label="Other category"
          value={value.categoryOther ?? ""}
          onChange={(categoryOther) => setValue({ ...value, categoryOther })}
        />
      )}
      <AmountInput
        label="Amount"
        required
        value={value.amount}
        onChange={(amount) => setValue({ ...value, amount })}
      />
      <SelectField
        label="Overage treatment"
        value={value.overageTreatment ?? ""}
        options={CAP_OVERAGE_TREATMENT_OPTIONS}
        onChange={(overageTreatment) =>
          setValue({
            ...value,
            overageTreatment: overageTreatment as CapOverageTreatment,
            sharedPercentage:
              overageTreatment === "shared" ? value.sharedPercentage : null,
          })
        }
      />
      {value.overageTreatment === "shared" && (
        <AmountInput
          label="Shared percentage"
          suffix="%"
          value={value.sharedPercentage}
          onChange={(sharedPercentage) =>
            setValue({ ...value, sharedPercentage })
          }
        />
      )}
    </Modal>
  );
}

function DeductionModal({
  state,
  existing,
  onClose,
  onSave,
}: {
  state: Extract<ModalState, { kind: "deduction" }>;
  existing: DeductionTerm[];
  onClose: () => void;
  onSave: (value: DeductionTerm) => void;
}) {
  const [value, setValue] = useState(state.value);
  const duplicate = hasDuplicate(existing, state.index, value.type);
  const valid = !!value.type && value.amount != null && !duplicate;

  return (
    <Modal
      title={state.index == null ? "Add deduction / recoup" : "Edit deduction / recoup"}
      description="Defines amounts that may reduce gross, net, or artist share."
      valid={valid}
      invalidMessage={
        duplicate
          ? "A deduction / recoup with this type already exists."
          : "Fill the minimum fields before saving this card."
      }
      onClose={onClose}
      onSave={() => onSave(value)}
    >
      <SelectField
        label="Type"
        required
        value={value.type ?? ""}
        options={DEDUCTION_TYPE_OPTIONS}
        onChange={(type) => setValue({ ...value, type: type as DeductionType })}
      />
      {value.type === "other" && (
        <TextInput
          label="Other type"
          value={value.typeOther ?? ""}
          onChange={(typeOther) => setValue({ ...value, typeOther })}
        />
      )}
      <AmountInput
        label="Amount"
        required
        value={value.amount}
        onChange={(amount) => setValue({ ...value, amount })}
      />
      <SelectField
        label="Cap treatment"
        value={value.capTreatment ?? ""}
        options={DEDUCTION_CAP_TREATMENT_OPTIONS}
        onChange={(capTreatment) =>
          setValue({
            ...value,
            capTreatment: capTreatment as DeductionCapTreatment,
          })
        }
      />
      <SelectField
        label="Deduction basis"
        value={value.deductionBasis ?? ""}
        options={DEDUCTION_BASIS_OPTIONS}
        onChange={(deductionBasis) =>
          setValue({
            ...value,
            deductionBasis: deductionBasis as DeductionBasis,
          })
        }
      />
    </Modal>
  );
}

function ConditionalModal({
  state,
  existing,
  onClose,
  onSave,
}: {
  state: Extract<ModalState, { kind: "conditional" }>;
  existing: ConditionalTerm[];
  onClose: () => void;
  onSave: (value: ConditionalTerm) => void;
}) {
  const [value, setValue] = useState(state.value);
  const duplicate = hasDuplicate(existing, state.index, value.type);
  const valid = !!value.type && !duplicate;

  return (
    <Modal
      title={state.index == null ? "Add conditional" : "Edit conditional"}
      description="Defines payout changes triggered by performance or show conditions."
      valid={valid}
      invalidMessage={
        duplicate
          ? "A conditional with this type already exists."
          : "Fill the minimum fields before saving this card."
      }
      onClose={onClose}
      onSave={() => onSave(value)}
    >
      <SelectField
        label="Type"
        required
        value={value.type ?? ""}
        options={CONDITIONAL_TYPE_OPTIONS}
        onChange={(type) =>
          setValue({ ...value, type: type as ConditionalType })
        }
      />
      {value.type === "other" && (
        <TextInput
          label="Other type"
          value={value.typeOther ?? ""}
          onChange={(typeOther) => setValue({ ...value, typeOther })}
        />
      )}
      <SelectField
        label="Trigger"
        value={value.trigger ?? ""}
        options={TRIGGER_OPTIONS}
        onChange={(trigger) =>
          setValue({ ...value, trigger: trigger as ConditionalTrigger })
        }
      />
      <AmountInput
        label="Trigger value"
        value={value.triggerValue}
        onChange={(triggerValue) => setValue({ ...value, triggerValue })}
      />
      <SelectField
        label="Payout effect type"
        value={value.payoutEffectType ?? ""}
        options={PAYOUT_EFFECT_OPTIONS}
        onChange={(payoutEffectType) =>
          setValue({
            ...value,
            payoutEffectType: payoutEffectType as PayoutEffectType,
          })
        }
      />
      <AmountInput
        label="Payout effect value"
        value={value.payoutEffectValue}
        onChange={(payoutEffectValue) =>
          setValue({ ...value, payoutEffectValue })
        }
      />
      <label className="flex items-center gap-2 text-[13px] text-ink-700">
        <input
          type="checkbox"
          checked={value.stacks}
          onChange={(event) => setValue({ ...value, stacks: event.target.checked })}
        />
        Stacks with other conditionals
      </label>
      <TextInput
        label="Label"
        value={value.label ?? ""}
        onChange={(label) => setValue({ ...value, label })}
      />
    </Modal>
  );
}

function EmailModal({
  show,
  artist,
  agent,
  venueName,
  deal,
  terms,
  summary,
  onClose,
}: {
  show: ShowSnapshot;
  artist: ArtistSnapshot;
  agent: AgentSnapshot;
  venueName: string;
  deal: Deal;
  terms: SettlementTerms;
  summary: TermsStatusSummary;
  onClose: () => void;
}) {
  const [emailDraft, setEmailDraft] = useState(() =>
    buildApprovalEmail({
      artistName: artist.name ?? "Artist",
      showDate: formatShowDateFull(show.date),
      venueName,
      agentName: agent.name,
      deal,
      terms,
    }),
  );
  const omittedWarnings = getOmittedCategoryWarnings(terms);

  return (
    <ModalFrame
      title="Email preview"
      description="Prototype email draft. Mariana can edit before sending."
    >
      {omittedWarnings.length > 0 && (
        <div className="mb-4 rounded-lg bg-amber-50 p-4 text-[12.5px] text-amber-950 ring-1 ring-amber-200/80">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <div className="font-semibold">Categories not listed</div>
              <p className="mt-1 leading-relaxed text-amber-900/85">
                The email draft now shows these categories by section so the
                agent can confirm whether they do not apply or need correction.
              </p>
              <div className="mt-3 space-y-1.5">
                {omittedWarnings.map((warning) => (
                  <div key={warning.section}>
                    <span className="font-medium">{warning.section}:</span>{" "}
                    <span>{warning.missing.join(", ")}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      <textarea
        value={emailDraft}
        onChange={(event) => setEmailDraft(event.target.value)}
        className="min-h-[380px] w-full resize-y rounded-lg bg-canvas-soft p-4 font-mono text-[12px] leading-relaxed text-ink-800 ring-1 ring-ink-200/70 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
      />
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <form action={sendApprovalEmail}>
          <input type="hidden" name="showId" value={show.id} />
          <input type="hidden" name="dealId" value={deal.id} />
          <Button variant="secondary" disabled={summary.state === "missing_terms"}>
            Send email
          </Button>
        </form>
        <form action={confirmAsAgent} onSubmit={onClose}>
          <input type="hidden" name="showId" value={show.id} />
          <input type="hidden" name="dealId" value={deal.id} />
          <input type="hidden" name="agentName" value={agent.name ?? "Agent"} />
          <input type="hidden" name="agentEmail" value={agent.email ?? ""} />
          <Button variant="brand" disabled={summary.state === "missing_terms"}>
            <CheckCircle2 className="h-4 w-4" />
            Confirm as agent
          </Button>
        </form>
      </div>
    </ModalFrame>
  );
}

function UnlockModal({
  showId,
  dealId,
  onClose,
}: {
  showId: string;
  dealId: string;
  onClose: () => void;
}) {
  return (
    <ModalFrame
      title="Unlock approved inputs?"
      description="Editing an approved deal moves it back to Requires approval."
    >
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <form action={unlockDealInputs}>
          <input type="hidden" name="showId" value={showId} />
          <input type="hidden" name="dealId" value={dealId} />
          <Button variant="danger">Unlock to edit</Button>
        </form>
      </div>
    </ModalFrame>
  );
}

function Modal({
  title,
  description,
  valid,
  invalidMessage = "Fill the minimum fields before saving this card.",
  onClose,
  onSave,
  children,
}: {
  title: string;
  description: string;
  valid: boolean;
  invalidMessage?: string;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}) {
  return (
    <ModalFrame title={title} description={description}>
      <div className="space-y-4">{children}</div>
      {!valid && (
        <div className="mt-4 rounded-lg bg-rose-50 p-3 text-[12px] text-rose-800 ring-1 ring-rose-200/80">
          {invalidMessage}
        </div>
      )}
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="brand" disabled={!valid} onClick={onSave}>
          Save card to deal terms
        </Button>
      </div>
    </ModalFrame>
  );
}

function ModalFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-900/30 p-6 backdrop-blur-sm">
      <div className="max-h-[calc(100vh-3rem)] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl ring-1 ring-ink-200/80">
        <div className="mb-5">
          <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
            {description}
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}

function SelectField<T extends string>({
  label,
  required = false,
  value,
  options,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  options: { value: T; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <InputField label={label} required={required}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        <option value="">Select</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </InputField>
  );
}

function TextInput({
  label,
  required = false,
  value,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputField label={label} required={required}>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </InputField>
  );
}

function AmountInput({
  label,
  required = false,
  value,
  suffix,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: number | null;
  suffix?: string;
  onChange: (value: number | null) => void;
}) {
  return (
    <InputField label={label} required={required}>
      <NumberInput
        defaultValue={value}
        suffix={suffix}
        onChange={onChange}
      />
    </InputField>
  );
}

function SnapshotMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-canvas-soft p-3 ring-1 ring-ink-200/60">
      <div className="font-mono text-[18px] font-semibold leading-none text-ink-900">
        {value}
      </div>
      <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-ink-400">
        {label}
      </div>
    </div>
  );
}

function ApprovalAuditLog({ terms }: { terms: SettlementTerms }) {
  const events = [...terms.approvalEvents].reverse().slice(0, 4);

  return (
    <div className="rounded-lg bg-canvas-soft p-3 ring-1 ring-ink-200/60">
      <div className="eyebrow mb-2 text-[10px] text-ink-500">
        Approval audit
      </div>
      {events.length === 0 ? (
        <div className="text-[12px] text-ink-400">No status changes yet.</div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <div key={event.id} className="text-[12px] leading-relaxed">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium capitalize text-ink-900">
                  {getApprovalAuditStatusLabel(event.status)}
                </span>
                <span className="font-mono text-[11px] tabular text-ink-500">
                  {formatApprovalTimestamp(event.at)}
                </span>
              </div>
              <div className="mt-0.5 text-ink-500">
                {event.actorName}
                {event.actorEmail ? ` · ${event.actorEmail}` : ""} ·{" "}
                {event.actorRole}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getApprovalAuditStatusLabel(status: SettlementTerms["approvalStatus"]) {
  if (status === "not_sent") return "Requires approval";
  return getApprovalStatusLabel(status);
}

function emptyCap(): CapTerm {
  return {
    id: randomId("cap"),
    category: null,
    amount: null,
    overageTreatment: null,
    sharedPercentage: null,
  };
}

function emptyDeduction(): DeductionTerm {
  return {
    id: randomId("deduction"),
    type: null,
    amount: null,
    capTreatment: null,
    deductionBasis: null,
  };
}

function emptyConditional(): ConditionalTerm {
  return {
    id: randomId("conditional"),
    type: null,
    trigger: null,
    triggerValue: null,
    payoutEffectType: null,
    payoutEffectValue: null,
    stacks: false,
    label: null,
  };
}

function upsert<T>(items: T[], index: number | null, value: T) {
  if (index == null) return [...items, value];
  return items.map((item, itemIndex) => (itemIndex === index ? value : item));
}

function hasDuplicate<T>(
  items: T[],
  currentIndex: number | null,
  value: string | null,
) {
  if (!value) return false;
  return items.some((item, index) => {
    if (index === currentIndex) return false;
    const candidate = getUniqueValue(item);
    return candidate === value;
  });
}

function getUniqueValue(item: unknown) {
  if (item && typeof item === "object") {
    if ("category" in item && typeof item.category === "string") {
      return item.category;
    }
    if ("type" in item && typeof item.type === "string") {
      return item.type;
    }
  }
  return null;
}

function getOmittedCategoryWarnings(terms: SettlementTerms) {
  return [
    {
      section: "Caps & Overage",
      missing: missingLabels(CAP_WARNING_OPTIONS, terms.caps, "category"),
    },
    ...getCapInputWarnings(terms.caps),
    {
      section: "Deductions / recoups",
      missing: missingLabels(DEDUCTION_WARNING_OPTIONS, terms.deductions, "type"),
    },
    ...getDeductionInputWarnings(terms.deductions),
    ...getConditionalInputWarnings(terms.conditionals),
  ].filter((warning) => warning.missing.length > 0);
}

function getCapInputWarnings(caps: CapTerm[]) {
  const missing = caps
    .flatMap((cap) => {
      const label = cap.category === "other" ? cap.categoryOther || "Other" : labelFor(cap.category);
      if (!label) return [];
      if (!cap.overageTreatment) return [`${label} overage treatment`];
      if (cap.overageTreatment === "shared" && cap.sharedPercentage == null) {
        return [`${label} shared percentage`];
      }
      return [];
    });

  return missing.length > 0
    ? [{ section: "Incomplete caps & overage", missing }]
    : [];
}

function getDeductionInputWarnings(deductions: DeductionTerm[]) {
  const missing = deductions.flatMap((deduction) => {
    const label =
      deduction.type === "other" ? deduction.typeOther || "Other" : labelFor(deduction.type);
    if (!label) return [];
    return [
      !deduction.capTreatment ? `${label} cap treatment` : null,
      !deduction.deductionBasis ? `${label} deduction basis` : null,
    ].filter(Boolean) as string[];
  });

  return missing.length > 0
    ? [{ section: "Incomplete deductions / recoups", missing }]
    : [];
}

function getConditionalInputWarnings(conditionals: ConditionalTerm[]) {
  const missing = conditionals.flatMap((conditional) => {
    const label =
      conditional.type === "other"
        ? conditional.typeOther || "Other"
        : labelFor(conditional.type);
    if (!label) return [];
    return [
      !conditional.trigger ? `${label} trigger` : null,
      !conditional.payoutEffectType ? `${label} payout effect` : null,
      conditional.payoutEffectValue == null ? `${label} payout value` : null,
    ].filter(Boolean) as string[];
  });

  return missing.length > 0
    ? [{ section: "Incomplete conditionals", missing }]
    : [];
}

function missingLabels<T extends { value: string; label: string }>(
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

function labelFor(value: string | null | undefined) {
  if (!value) return "";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function randomId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatApprovalTimestamp(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function statusVariant(summary: TermsStatusSummary) {
  if (summary.state === "terms_approved") return "brand";
  if (summary.state === "missing_terms") return "rose";
  return "amber";
}

function approvalStatusVariant(status: SettlementTerms["approvalStatus"]) {
  if (status === "approved") return "brand";
  if (status === "sent") return "amber";
  return "default";
}

function statusAccent(summary: TermsStatusSummary): "brand" | "amber" | "rose" {
  if (summary.state === "terms_approved") return "brand";
  if (summary.state === "missing_terms") return "rose";
  return "amber";
}

const inputClass =
  "h-10 w-full rounded-lg border border-ink-200/70 bg-white px-3 text-[13px] text-ink-900 focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-700/20 disabled:bg-ink-50 disabled:text-ink-400";
