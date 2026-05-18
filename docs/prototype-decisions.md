# Prototype Decisions

## Product Direction

The prototype is now **Deal Inputs Approval** for existing Vs and % Net deals. It does not settle the show. It lets Mariana model the negotiated payout inputs, send them for agent approval, and lock the approved version before settlement night.

## Product Decisions

### Vs and % Net deals are included

Vs and % Net deals carry the most settlement ambiguity because guarantees, percentages, caps, recoups, overages, and conditionals can all change payout interpretation.

Flat, % Gross, and Door deals stay out of scope.

### Deal Inputs naming

The UI uses **Deal Inputs** everywhere. The goal is to make the model feel like editable structured deal data, not a separate interpretation layer.

The show detail page stays read-only and scannable:

- base deal input summary
- Missing inputs / Requires approval / Approved status
- prominent Review deal inputs action

The review page is where Mariana edits:

- core fields
- caps
- deductions / recoups
- overages
- conditionals
- other free text

### Optional objects use add/edit modals

Caps, deductions/recoups, overages, and conditionals are added through section-specific modals. A card is only created when the minimum identifying fields are present.

This avoids half-created rows cluttering the page while still supporting multiple negotiated objects per section.

Each section also blocks duplicate card types. For example, Mariana cannot create two hospitality caps, two marketing recoups, two hospitality overage rules, or two sellout bonus conditionals in the same deal.

Treatment, trigger, and payout details are optional for the prototype. They can enrich the approval summary, but they do not create missing-input alerts because Mariana may only need to record that the object exists at this stage.

Before sending the approval email, the preview warns Mariana about standard categories with no saved input. This catches possible omissions without forcing every category to be modeled as a mandatory field.

The Deal Inputs page also shows Missing input warning badges on optional sections with no saved input, so omissions are visible before Mariana reaches the email step.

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
- `overages`
- `conditionals`
- `otherTerms`

Existing `expense_cap` and `hospitality_cap` are seeded into cap cards for compatibility. No normalized tables are added for the prototype.

Existing `bonuses_json` is seeded into Conditional cards because bonuses, walkouts, thresholds, and ratchets are all conditional payout effects in the new model.

Existing `deal_notes_freetext` is seeded into Other and saved back from the Other textarea. This keeps Mariana's original negotiated prose visible in the editable Deal Inputs flow.

## Scoped Out

- Add-deal workflow
- Real email delivery
- Agent portal and auth
- AI extraction
- Full audit log
- Full settlement calculator rewrite
- Normalized input tables

## Final MVP Summary

Mariana reviews structured Deal Inputs, adds payout-impacting objects through modals, sends the canonical summary to the agent, and locks the approved version. Missing inputs block sending; approved inputs require unlock before editing.
