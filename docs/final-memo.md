# Greenroom Deal Inputs Approval Memo

## Context & Problem

Greenroom is meant to be the operating system for independent venues, but settlement is where that promise breaks down: only 18% of customers actively use the in-app settlement tool, while 82% default to spreadsheets. At The Crescent, Mariana still relies on spreadsheets and email because complex **Vs** and **% Net** deals are unsupported in the app and require interpretation before calculation.

The problem is not just missing calculator coverage. Settlement depends on agreed rules: cap overage treatment, recoup treatment, deduction basis, and conditional payout logic. When those rules are unclear, ambiguity reaches the worst moment: late settlement, under pressure, with Mariana, the tour manager, and sometimes the agent trying to agree on what the deal meant.

To decide where to focus, I inspected deal fields, free-text notes, `recoups_json`, `bonuses_json`, settlement notes, signoff text, and the external dispute thread. I classified **confirmed friction** as visible clarification, challenge, concession, reissue, or follow-up; **trust-risk** as complex terms likely to require manual explanation even without a recorded dispute. The strongest signal was in 304 Vs / % Net deals:

| Finding | Data |
|---|---:|
| Confirmed friction cases | 18 / 304 = 5.9% |
| Trust-risk / explanation burden cases | 151 / 304 = 49.7% |
| Confirmed friction involving recoup / overage | 17 / 18 |
| Cap-exceeding cases with treatment clearly stated in notes | 5 / 215 |
| Agreed recoup shows with no explicit treatment in deal prose | 36 / 36 |

This points to a narrower product bet: before Greenroom can calculate complex settlements in-app, it needs a structured and approved version of the payout-impacting deal inputs. I focused on **Deal Inputs Approval for Vs / % Net deals** because this is the largest complex unsupported segment and the place where missing treatment logic most clearly creates settlement friction.

Product thesis:

> Greenroom should not try to calculate complex settlements from unapproved or ambiguous deal terms. First, it needs a structured, approved version of the inputs that determine settlement math.

This is the right slice because it is upstream of calculation. Greenroom cannot calculate a reliable Vs / % Net settlement until it knows the agreed rules. The MVP does not rebuild settlement end-to-end; it creates the foundation for real in-app settlement calculation.

## Objective & Metrics

Reduce preventable settlement friction in Vs / % Net deals by making payout-impacting deal inputs explicit, structured, and agent-approved before settlement.

| Type | Metric |
|---|---|
| Leading adoption | % of Vs / % Net deals with approved Deal Inputs before show day |
| Leading quality | % of approved Deal Inputs with no missing treatment fields |
| Lagging outcome | Recoup, overage, or deal-term challenge rate after settlement |
| Guardrail | Median time to complete Deal Inputs |

## Why This Slice, Not Others

| Slice | Why valuable | Why not first |
|---|---|---|
| Deal Inputs Approval | Captures the rules before settlement and directly addresses missing treatment logic | Chosen first |
| Recoup / overage workflow | Tied to 17 / 18 confirmed friction cases | Too narrow alone; recoups and overages need approved deal context |
| Expense readiness | Calculation depends on complete, categorized expenses | Comes next after the rules are defined |
| 2am calculation walkthrough | Moves Greenroom toward in-app settlement calculation | Too fragile until deal rules and expense inputs are ready |
| Post-show agent / TM summary | Helps agents and tour managers understand the settlement result | Downstream; sharing a calculation only works once the calculation is trusted |
| Audit trail | Protects trust when terms change | Not core MVP; approved status and lock/reset are enough for prototype |
| Dispute resolution | Handles exceptions after trust breaks | Cleanup, not prevention |
| Real-time prediction | Could flag risk earlier | Premature without reliable structured deal, expense, and settlement data |

## Solution Scope

### In Scope

- Existing seeded Vs and % Net deals.
- Read-only Deal Inputs status on the show detail page.
- Editable Deal Inputs review page with Core, Caps & Overage, Deductions / Recoups, Conditionals, and Other notes.
- Missing-input badges and pre-send warnings.
- Editable approval email preview with simulated send and simulated agent confirmation.
- Approved-state lock; editing or unlocking resets the deal to Requires approval.
- Flexible sections stored in `settlement_terms_json`.

### Out of Scope

- Full Vs / % Net settlement calculator.
- Add-deal and create-show workflows.
- Real email delivery, agent portal, and authentication.
- AI extraction from notes or emails.
- Full audit trail, dispute workflow, PDF export, and normalized settlement-term tables.

These were cut to prove one core bet first: whether structured, approved deal inputs are the right foundation before expanding into calculation, collaboration, export, or dispute handling.

## User Flow

Mariana opens an existing Vs / % Net show and sees whether the deal inputs are **Missing inputs**, **Requires approval**, or **Approved**. From the show detail page, she clicks **Review deal inputs** and edits the settlement-critical inputs: base economics, cap and overage rules, deductions / recoups, conditionals, and other deal notes seeded from the original free text.

Greenroom warns Mariana when optional sections are empty or saved cards have missing interpretation fields. Core missing inputs block approval readiness; optional treatment gaps warn but do not block sending, because the approval email may be the moment Mariana asks the agent to clarify them.

Once core inputs are complete, Mariana opens an editable approval email. Sending the email moves the approval status to `sent`. The prototype then simulates the agent confirming the email link, which marks the deal `Approved` and locks the inputs. If Mariana unlocks or edits the approved deal, approval resets to **Requires approval**.

## Design Choices & Trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| Reuse existing deal fields | Headline fields are mostly captured correctly | Still depends on existing data quality |
| Use flexible cards | Better fit for negotiated caps, recoups, and conditionals | Less structured than a normalized model |
| Merge Caps & Overage | The cap and above-cap rule are one settlement object | Card is denser than a cap-only row |
| Store sections in `settlement_terms_json` | Fast prototype without schema sprawl | Less queryable and enforceable |
| Warnings instead of hard blockers | Missing treatment may require agent clarification | Mariana can still send despite warnings |
| Email approval, not agent portal | Agents already use email | Does not prove portal engagement |
| No AI in MVP | Deterministic and honest | More manual work for Mariana |

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Mariana may see structured review as extra admin | Limit to Vs / % Net deals and validate completion time |
| Some friction may come from late expenses, not deal terms | Ship expense readiness and cap mapping next |
| Trust-risk may be overstated | Validate the 151 trust-risk cases with Mariana |
| Non-blocking warnings may allow ambiguity through | Track approved deals with no missing treatment fields |
| Internal modeling alone may not create trust | Add settlement summary and calculation walkthrough next |
| Agent approval may be low-quality | Pilot with real agents and track post-settlement challenges |

## Validation Plan

| Stage | Method | Success measure |
|---|---|---|
| 1. Usability test with Mariana | Run 10 historical Vs / % Net deals through Deal Inputs Approval: clean deals, trust-risk deals, and confirmed-friction deals | Mariana can model most deals without help; median completion time is acceptable; hesitation points are about real ambiguity, not UI confusion |
| 2. Historical preventability audit | Compare modeled Deal Inputs against original notes, emails, `recoups_json`, `bonuses_json`, settlement notes, and known outcomes | Most friction-driving terms are structurally captured or surfaced as missing before approval |
| 3. Production outcome tracking | Track Vs / % Net deals after release | Leading: % approved before show day. Quality: % approved with no missing treatment fields. Lagging: recoup, overage, or deal-term challenge rate after settlement. Guardrail: median completion time |

## What I Would Ship Next

The next step should be judged by one question:

> Does this move Greenroom closer to trusted in-app settlement calculation?

| Priority | Next step | Why |
|---:|---|---|
| 1 | Settlement Input Readiness | Deal Inputs define the rules; Input Readiness ensures actual expenses, recoups, and cap categories are complete and mapped before settlement |
| 2 | 2am Calculation Walkthrough | Applies approved Deal Inputs to gross, fees, expenses, caps, recoups, and conditionals to produce an explainable artist payout |
| 3 | Post-show Agent / TM Summary | Shares the calculated settlement result and assumptions in a readable format |
| 4 | Audit Trail | Protects trust once terms, expenses, and calculations are edited over time |
| 5 | Dispute Resolution | Handles exceptions after trust breaks |

The immediate next step is **Settlement Input Readiness** because calculation has two dependencies: approved rules and complete inputs. Deal Inputs Approval solves the first; expense and recoup readiness solves the second. Once both are in place, Greenroom can credibly calculate real Vs / % Net settlements in-app.
