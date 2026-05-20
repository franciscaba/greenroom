# Prototype Decisions

## Product Direction

The prototype is now **Deal Terms Approval** for existing Vs and % Net deals. It does not settle the show. It lets Mariana model the negotiated payout inputs, send them for agent approval, and lock the approved version before settlement night.

## Product Decisions

### Vs and % Net deals are included

Vs and % Net deals carry the most settlement ambiguity because guarantees, percentages, caps, recoups, overages, and conditionals can all change payout interpretation.

Flat, % Gross, and Door deals stay out of scope.

### Deal Terms naming

The UI uses **Deal Terms** everywhere. The goal is to make the model feel like editable structured deal data, not a separate interpretation layer.

The show detail page stays read-only and scannable:

- base deal term summary
- Missing inputs / Requires approval / Approved status
- prominent Review deal terms action

The review page is where Mariana edits:

- core fields
- caps & overage treatment
- deductions / recoups
- conditionals
- other free text

### Optional objects use add/edit modals

Caps & Overage, deductions/recoups, and conditionals are added through section-specific modals. A card is only created when the minimum identifying fields are present.

This avoids half-created rows cluttering the page while still supporting multiple negotiated objects per section.

Each section also blocks duplicate card types. For example, Mariana cannot create two hospitality caps, two marketing recoups, or two sellout bonus conditionals in the same deal.

Treatment, trigger, and payout details are optional for the prototype. They can enrich the approval summary, but they do not block saving because Mariana may need to record that the object exists before every interpretation is settled.

Before sending the approval email, the preview warns Mariana about standard categories with no saved input and saved cards that still have missing interpretation fields. This catches possible omissions without forcing every category to be modeled as mandatory.

The generated email also mirrors the Deal Terms sections. Within Caps & Overage, Deductions / Recoups, and Conditionals, it lists the saved terms, calls out standard categories not listed, and translates incomplete fields into plain-language confirmation questions for the agent.

The Deal Terms page also shows Missing input warning badges on optional sections with no saved input, so omissions are visible before Mariana reaches the email step. Caps & Overage and Deductions / Recoups additionally list which standard categories are not yet represented in the section. Conditionals do not show missing-category warnings because many deals legitimately have no conditional payout rules.

### Approval locks the model

Approved inputs are read-only. If Mariana needs to change them, she clicks Unlock to edit, confirms the modal, and the deal moves back to Requires approval.

The Approval Snapshot stores a lightweight `approvedAt` timestamp when the prototype-only agent confirmation button is clicked. This is enough for the demo to show when sign-off happened without implementing a full audit log.

### Email approval is simulated

The Approval Snapshot opens a modal with an editable email draft. Send email sets the approval snapshot to sent. Confirm as agent simulates the emailed approval link and marks the inputs Approved.

There is no real email delivery, portal, or authentication.

## Schema Decisions

Core fields stay on `deals`:

- `deal_type`
- `guarantee_amount`
- `percentage`
- `percentage_basis`

Flexible sections live in `settlement_terms_json`:

- `approvalStatus`
- `approvedAt`
- `caps`
- `deductions`
- `conditionals`
- `otherTerms`

Final MVP schema:

| Section | Fields |
|---|---|
| Core | `deal_type`, `guarantee_amount`, `percentage`, `percentage_basis` |
| Caps & Overage | `cap_category`, `cap_amount`, `overage_treatment`, `shared_percentage` |
| Deductions / Recoups | `deduction_type`, `amount`, `cap_treatment`, `deduction_basis` |
| Conditional Terms | `condition_type`, `trigger_metric`, `trigger_value`, `payout_effect_type`, `payout_effect_value`, `stacks` |
| Other | `notes` |
| Deal Status | `requires_approval`, `approved` as product states, backed by approval snapshot values `not_sent`, `sent`, `approved` |

Existing `expense_cap` and `hospitality_cap` are seeded into cap cards for compatibility. No normalized tables are added for the prototype.

Caps and overage are intentionally merged. The cap amount and the rule for what happens above that cap are one settlement object, so splitting them made it easier for Mariana to approve a cap without defining its payout consequence.

Existing `bonuses_json` is seeded into Conditional cards because bonuses, walkouts, thresholds, and ratchets are all conditional payout effects in the new model.

Existing `deal_notes_freetext` is seeded into Other and saved back from the Other textarea. This keeps Mariana's original negotiated prose visible in the editable Deal Terms flow.

## Scoped Out

- Add-deal workflow
- Real email delivery
- Agent portal and auth
- AI extraction
- Full audit log
- Full settlement calculator rewrite
- Normalized input tables

## Final MVP Summary

Mariana reviews structured Deal Terms, adds payout-impacting objects through modals, sends the canonical summary to the agent, and locks the approved version. Missing core inputs block approval readiness. Missing optional interpretation fields create warnings before send, but do not block the email because the agent may be the person who clarifies them. Approved inputs require unlock before editing.
