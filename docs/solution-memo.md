# Greenroom Deal Inputs Approval Memo

## Slice

The prototype focuses on **Deal Inputs Approval** for Vs and % Net deals. It makes payout-impacting inputs explicit before settlement night and simulates agent confirmation by email.

This is narrower than rebuilding settlement math. The missing layer is not calculation; it is getting the negotiated payout model into Greenroom clearly enough that agent and venue agree on it before settlement.

## Why This Slice

The case data points to disputes around caps, recoups, overages, and conditional payout rules. Those are most common and highest-risk in Vs and % Net deals.

This slice gives Mariana a structured way to define:

- core deal economics
- caps
- deductions / recoups
- overages
- conditionals seeded from existing bonuses
- other notes seeded from existing deal free text

## Design Choices

- **Deal Inputs naming:** The UI frames this as editable structured data, not an abstract interpretation layer.
- **Add/edit modals:** Optional objects only become cards after minimum identifying fields are complete.
- **No duplicate object types:** A section can only have one card for each selected type/category.
- **Optional details stay optional:** Treatment, trigger, and payout fields enrich the summary but do not block saving or approval.
- **Pre-send omission warning:** The email preview flags standard categories with no saved input so Mariana can catch possible omissions before agent sign-off.
- **Section warning badges:** Empty optional sections are marked as Missing input on the Deal Inputs page before Mariana reaches the email step.
- **Preserve existing deal data:** Existing caps, bonuses, and deal free text are carried into the new Deal Inputs model instead of being stranded in the old fields.
- **Computed status:** Missing inputs, Requires approval, and Approved are derived from saved inputs and approval state.
- **Approval lock:** Approved inputs are read-only until Mariana explicitly unlocks them.
- **Light approval timestamp:** The snapshot records when agent approval was confirmed, without building full audit history.
- **Editable email draft:** The demo keeps approval lightweight with an editable email modal and prototype-only Confirm as agent action.
- **No AI:** Mariana defines the inputs manually in this MVP.

## What I Cut

- Full settlement calculator rewrite.
- Agent portal, auth, and real email delivery.
- AI extraction or ambiguity detection.
- Full audit log and per-field history.
- Normalized input tables.
- Add-deal workflow.

## Validation Plan

- Mariana usability test on 10 real Vs/% Net deals.
- Check whether the Add/Edit modal model is faster than editing free text.
- Measure how often agents approve without follow-up.
- Track missing-input rate before show day.
- Track recoup/overage disputes after adoption.

## Loom Walkthrough Outline

1. Open a show and point out the read-only Deal Inputs summary.
2. Open Review deal inputs.
3. Edit core inputs and add a cap through a modal.
4. Add a recoup and show that treatment can be captured when known.
5. Show Missing inputs versus Requires approval.
6. Send deal and preview the email.
7. Confirm as agent and show the locked Approved state.
8. Unlock to edit and show that approval is required again.
