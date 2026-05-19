# Greenroom Deal Modeling Memo

## Context

Greenroom is meant to be the operating system for independent venues. In the brief, settlement is the point where that promise is weakest: only 18% of customers actively use the in-app settlement tool, while 82% default to spreadsheets.

At The Crescent, Mariana uses Greenroom for parts of the workflow, but the settlement process still crosses Google Sheets, email, POS data, receipts, texts, and memory. Mariana is not the problem; she is compensating for product gaps with tools she trusts more than the app for complex settlements. Marcus also believes a past bad settlement experience contributed to an agent routing shows elsewhere, representing about $80K in lost gross revenue.

## Problem

Settlement at The Crescent is not failing because Mariana cannot do the math. It is failing because the deal logic that determines the math is not captured in a structured, mutually confirmed way before show night.

Greenroom already records some reliable inputs: shows, ticket sales, deal fields, expenses, and lifecycle status. The narrower gap is deal interpretation. The assumptions that turn prose into math often live in free-text notes, agent emails, spreadsheets, and verbal interpretation. The highest-risk moments are where prose must become math: Vs deals, recoups, caps, bonuses, walkout pots, and deduction order.

That matters because ambiguity gets pushed into the late-night settlement conversation or the agent's next-day review, where it is slower, more emotional, and more expensive to resolve. The primary trust failure this prototype targets is **interpretation trust**: did Mariana and the agent apply the deal the same way before settlement math began?

## Objective

Reduce preventable settlement friction caused by unclear deal terms, especially around Vs deals, recoups, caps, bonuses, and deduction order.

| Type | Metric | Why it matters |
|---|---|---|
| Leading adoption | % of Vs / % Net deals with approved Deal Inputs before show day | Measures whether the workflow is adopted before settlement pressure |
| Leading quality | % of approved Vs / % Net deals with no missing treatment fields | Measures whether approval actually improves structure, not just procedural sign-off |
| Lagging outcome | Recoup, overage, or deal-term challenge rate after settlement | Measures whether the feature reduces the clearest settlement friction |
| Secondary lagging | % of settlements requiring reissue, concession, or post-show clarification | Captures trust failures that may not appear as formal disputes |
| Guardrail | Median time to approve Deal Inputs | Ensures the workflow does not add too much burden for Mariana |

## Slice Comparison

I ranked slices by impact, effort, business alignment, and user-problem alignment. The choice was not "the only useful thing to build"; it was the best first cut given the evidence and case constraints.

| Rank | Slice | Impact | Effort | Business alignment | User-problem alignment | Why this position | Why it might not work |
|---:|---|---|---|---|---|---|---|
| 1 | Deal modeling + approval readiness before settlement | High | Medium | Very high | Very high | Best fit for the root cause: headline deal fields are mostly captured, but settlement-critical treatment rules are missing. It prevents ambiguity before it becomes a late-night fight. | Could add review burden, be ignored by Mariana, stall if agents do not confirm, or miss friction caused by late operational changes. |
| 2 | Recoup / overage treatment workflow | High | Low-Medium | High | Very high | Most directly tied to confirmed friction: 17 / 18 confirmed friction cases involved disputed recoup or overage. Narrower and easier than full deal modeling. | It may catch disputes late rather than prevent them. It also misses walkouts, ratchets, bonuses, and broader Vs logic. |
| 3 | Settlement readiness checklist before show night | High | Medium | High | High | Strong operational fit for fewer show-night surprises; can combine missing expenses, cap overages, unresolved recoups, and ambiguous terms. | Could become a broad checklist. If it only flags issues without structured agreement, Mariana still resolves ambiguity manually. |
| 4 | Agent-confirmed deal truth / shared deal summary | High | Medium-High | Very high | High | Directly addresses the lack of a canonical agent-approved deal interpretation. Strong prevention mechanism for Coastal Spell-style disputes. | Depends on agent engagement and crosses company/customer boundaries, making it harder to prototype credibly. |
| 5 | Explainable settlement statement / show-your-work view | Medium-High | Medium | High | High | Strongly aligned with Diego and Sarah: they need traceable math. Helps trust at settlement and next-day review. | More downstream. If deal terms are ambiguous, a better explanation may expose ambiguity rather than resolve it. |
| 6 | Vs deal calculator support | Medium-High | High | High | Medium-High | Obvious product gap that could reduce spreadsheet fallback. | Calculator support alone does not solve ambiguity, recoup treatment, cap treatment, or trust. |
| 7 | Expense readiness / receipt provenance | Medium | Medium-High | Medium-High | Medium-High | Mariana spends time chasing expenses and Diego flags surprise expenses. | The data points more strongly to recoup/overage treatment than missing expenses alone. |
| 8 | GM approval / risk signoff view | Medium | Low-Medium | Medium-High | Medium | Marcus signs off with limited context and cares about reputation risk. | Too late in the workflow; ambiguity has already reached settlement. |
| 9 | Post-show dispute / revision workflow | Medium | Medium | Medium | Low-Medium | Helps clean up disputes, track concessions, and preserve history. | Downstream cleanup after trust is already damaged. |
| 10 | Full settlement operating system rebuild | Very high theoretical | Very high | High | High | Would address deal terms, expenses, calculation, signoff, agent review, and disputes. | Too broad for the case and impossible to take deep in the timebox. |

## Slice Chosen

I chose **deal modeling**. Approval is part of the prototype, but the slice is the upstream model: can Greenroom capture what the deal means clearly enough that calculation, communication, and approval can trust it?

This is foundational. If Greenroom does not know what the deal means, every downstream workflow inherits ambiguity. A better calculator can still produce an untrusted answer if the recoup treatment, cap treatment, walkout trigger, or deduction order was never clearly modeled and agreed.

The local data supports focusing here:

- 537 total seeded deals.
- 502 settled shows.
- Vs is the largest deal type: 195 deals, or 36.3%.
- Vs + % Net totals 304 deals, or 56.6% of all deals.
- Among Vs / % Net deals, 94.4% have an expense cap, 100% have a hospitality cap, 31.6% have structured bonuses, and 100% have free-text notes.
- Vs deals have a higher dispute rate than flat deals: 7.2% vs 1.6%.

The deeper analysis supports a narrower claim: the simple headline terms are mostly captured, but settlement treatment logic is not. That is where the product is missing data.

| What Greenroom already captures reliably | What is usually missing or outside the model |
|---|---|
| Deal type, guarantee, percentage, percentage basis | Recoup treatment and deduction order |
| Expense cap and hospitality cap amounts | What happens when a cap is exceeded |
| Some structured bonuses in `bonuses_json` | Walkout / ratchet / tier logic reconciled with prose |
| Ticket sales, expenses, settlement totals, recoup rows | Why a recoup was agreed and where authority came from |
| Free-text deal notes | Agent-confirmed canonical interpretation |

The strongest evidence is that Mariana is not broadly failing to enter the easy fields. Across the 304 Vs + % Net deals, deal type matched prose in 289 / 290 parseable cases, guarantee and percentage matched in all parseable cases, expense cap matched in 271 / 271 parseable cases, and hospitality cap matched in 182 / 182 parseable cases.

The missing data is in the treatment rules. Of the 304 Vs + % Net deals, 18 had confirmed friction and 151 carried trust-risk / explanation burden. Among the 18 confirmed friction cases, 17 involved disputed recoup or overage treatment, and all 18 had positive or neutral signoff before a later issue. There were also 215 deals where expense or hospitality caps were exceeded, but only 5 clearly stated cap-overage treatment in the notes. For agreed recoups, 36 / 36 shows had no explicit recoup/treatment language in the deal prose.

The conclusion is: the main issue is not bad user data entry, and not only unsupported calculator coverage. The main issue is missing settlement treatment logic. The highest-leverage slice is upstream: prevent ambiguous deal terms from reaching show night.

I also separated unsupported deals from ambiguous deals. The highest-risk bucket is not simply "unsupported by the calculator"; it is deals that are both hard for Greenroom to calculate and unclear to interpret.

| Deal state | Meaning | Product implication |
|---|---|---|
| Supported and clear | Greenroom can calculate it and terms are unambiguous | Existing flow can work |
| Unsupported but clear | Humans agree on terms, but Greenroom cannot calculate it | Calculator/modeling gap |
| Supported but ambiguous | Tool can calculate, but the assumption may be wrong | Trust/confirmation gap |
| Unsupported and ambiguous | Tool cannot calculate it and terms are unclear | Highest-risk slice |

## Why Not Other Slices

The comparison above is why I did not start with the calculator, expense readiness, dispute workflow, or a full operating-system rebuild. Those are valid slices, but they either happen after ambiguity already exists, solve adjacent trust failures, or require too much scope. Deal modeling is the narrowest upstream cut that creates a foundation for the other slices.

## Solution Definition

The prototype turns the existing show workflow into a Deal Inputs model for existing Vs and % Net deals.

On the show detail page, Mariana sees a read-only Deal Inputs summary and status. On the review page, she can edit a structured model with core economics, Caps & Overage, deductions / recoups, conditionals, and other notes. The right side of the page shows an Approval Snapshot with `not sent`, `sent`, or `approved`.

The prototype preserves existing Greenroom data instead of replacing it:

- `deal_type`, `guarantee_amount`, `percentage`, and `percentage_basis` stay as core fields.
- `expense_cap` and `hospitality_cap` seed Caps & Overage cards.
- `bonuses_json` seeds conditional cards.
- `deal_notes_freetext` seeds Other and is saved back from the Other textarea.

The final MVP model is intentionally small:

| Section | Captures |
|---|---|
| Core | Deal type, guarantee, percentage, and percentage basis |
| Caps & Overage | Cap category, cap amount, overage treatment, and shared percentage when relevant |
| Deductions / Recoups | Deduction type, amount, cap treatment, and deduction basis |
| Conditional Terms | Condition type, trigger, trigger value, payout effect, payout value, and stacking |
| Other | Free-text notes seeded from the original deal prose |

To reduce omissions, empty optional sections show `Missing input` badges. Before Mariana sends the approval email, Greenroom also warns about standard categories with no saved input and saved cards with missing interpretation fields, such as cap overage treatment, deduction cap treatment, deduction basis, or conditional payout details. The warning does not block sending; it makes the risk visible without forcing fake data when a category truly does not apply or when the agent needs to clarify it.

Core missing inputs block approval readiness. Optional treatment gaps create warnings but do not block sending, because the approval email may be the moment Mariana asks the agent to clarify them.

The approval flow is intentionally lightweight. Mariana opens an editable email draft generated from the modeled Deal Inputs, sends it, and the prototype simulates agent confirmation. Once approved, the deal locks. Unlocking it moves the deal back to Requires approval.

## User Flow

1. Mariana opens a show.
2. The show detail page shows whether Deal Inputs are Missing inputs, Requires approval, or Approved.
3. Mariana clicks Review deal inputs.
4. She reviews and edits core economics: deal type, guarantee, percentage, and basis.
5. She adds or edits cards for Caps & Overage, deductions / recoups, and conditionals.
6. Empty optional sections show Missing input badges.
7. She reviews Other notes, seeded from the original free-text deal notes.
8. The Approval Snapshot shows whether approval is not sent, sent, or approved.
9. Once core inputs are complete, Mariana opens an editable approval email.
10. Greenroom warns about missing standard categories and incomplete optional interpretation fields before send.
11. Mariana sends the email.
12. The approval status becomes sent.
13. The prototype simulates agent confirmation.
14. The deal becomes Approved and locks.
15. If Mariana unlocks it, approval resets and the deal requires approval again.

## Prototype Decisions

| Decision | Why | Trade-off |
|---|---|---|
| Deal modeling as the slice | It is upstream of calculation, communication, and disputes. | Does not immediately solve every settlement math gap. |
| Vs and % Net only | They carry the highest interpretation burden and represent 56.6% of seeded deals. | Flat, gross %, and door deals stay out. |
| Flexible cards instead of four hardcoded fields | Captures caps, recoups, bonuses, and other terms more realistically. | Less queryable than normalized tables. |
| Merge Caps & Overage | The cap and the rule for costs above that cap are one settlement object. | The card is denser than a cap-only row. |
| Preserve existing fields | Avoids losing data already in Greenroom. | Requires mapping old fields into new sections. |
| Store flexible sections in `settlement_terms_json` | Fastest way to prove the model without adding normalized tables. | Less queryable and less enforceable than a production schema. |
| Warning badges instead of hard blockers | Avoids forcing fake data when a section does not apply or needs agent clarification. | Mariana can still send despite warnings. |
| Editable email draft | Matches current agent workflow and gives Mariana control. | Email edits are not fully structured or tracked. |
| Simulated approval | Proves the workflow quickly. | Does not prove deliverability or real click tracking. |
| Lock after approval | Prevents silent changes after sign-off. | Requires an unlock flow for legitimate edits. |
| No AI | Keeps the prototype deterministic and honest. | More manual work for Mariana. |

## In Scope

- Existing Vs and % Net deals.
- Editable Deal Inputs model for core fields and payout-impacting objects.
- Caps & Overage, deductions / recoups, conditionals, and other notes.
- Data preservation from existing caps, bonuses, and free-text notes.
- Missing input badges and pre-send omission warnings.
- Editable approval email preview.
- Simulated send and simulated agent confirmation.
- Approved-state lock.
- Settlement page status display without changing settlement math.

## Constraints

- The prototype works on existing seeded deals only.
- There is no add-deal workflow.
- There is no create-show workflow.
- There is no real email delivery.
- There is no real agent portal or authentication.
- There is no full settlement calculator rewrite.
- There is no AI extraction.
- Flexible sections are stored in `settlement_terms_json` for prototype speed.
- Approval confirmation is prototype-only.

## Risks

| Risk | Why it matters | What would disprove or change the slice |
|---|---|---|
| Mariana may not want to structure deals before settlement | Deal review can still be messy and negotiated over email. If this adds work at the wrong moment, it becomes admin burden. | User testing shows Mariana prefers a later checklist or email-based clarification flow over structured deal modeling before settlement. |
| The data does not prove all friction starts in the deal model | The data supports the thesis, but some recoup/overage issues may come from late operational changes, missing expenses, or weak approval context. | Disputed recoups are mostly caused by show-night changes or missing expense approval rather than ambiguous deal terms. |
| Confirmed friction is visibly small | Confirmed friction is 18 / 304 Vs + % Net deals, or 5.9%. The larger opportunity depends on the 151 trust-risk cases representing real burden. | Mariana says walkouts, ratchets, recoups, and cap overages do not slow her down or create anxiety when no dispute is recorded. |
| Basic structured fields already match prose | Deal type, guarantee, percentage, and caps are mostly correct. The problem is not broad bad data entry. | Existing schema can already represent the treatment rules, and the real issue is only UX/enforcement. |
| The MVP could become too broad | Deal modeling can sprawl into every term: bonuses, walkouts, ratchets, recoups, caps, overages, deduction order, agent approval, and calculation. | The workflow cannot prove value without modeling every edge case; then the better MVP is only cap and recoup treatment for Vs deals. |
| Internal structure does not create trust by itself | Agents and tour managers still need to see the math, source, approval, and what changed. A hidden model is not enough. | Agents and TMs ask the same questions after the deal is modeled; then the next slice should shift toward agent-facing confirmation or settlement explanation. |
| Agents may approve without reading carefully | Approval can create false confidence if the email is skimmed. | Approval emails do not reduce next-day agent follow-up or correction requests. |
| Approved terms can become stale | Deals change after approval, and this prototype has no full version history. | Unlock/edit events become common enough that lightweight versioning is required before broader rollout. |
| This does not solve every settlement failure | Receipt proof, late expenses, math bugs, and source provenance can still cause disputes. | Post-launch challenges cluster around receipts or expense approval rather than deal interpretation. |

## Validation Plan

| Stage | What we validate | Method | Success measure |
|---|---|---|---|
| 1. Usability test with Mariana | Can Mariana model historical Vs / % Net deals accurately and quickly? | Run 10 historical deals through the Deal Inputs flow: clean deals, trust-risk deals, and confirmed-friction deals. | She can complete most deals without help; median completion time is acceptable; hesitation points reveal true deal ambiguity, not UI confusion. |
| 2. Historical preventability audit | Would the new model have captured the terms that later mattered? | Compare modeled Deal Inputs against original deal notes, emails, `recoups_json`, `bonuses_json`, settlement notes, and known outcomes. | Most friction-driving terms are either captured structurally or surfaced as missing before approval. |
| 3. Production outcome tracking | Does the feature reduce preventable settlement friction? | Track Vs / % Net deals after release. | Leading adoption: % approved before show day. Leading quality: % approved with no missing treatment fields. Lagging: recoup, overage, or deal-term challenge rate after settlement. Guardrail: median time to complete Deal Inputs. |

## What I Would Ship Next

After validating deal modeling, I would prioritize the next slices by whether they move Greenroom closer to calculating real settlements in-app. The roadmap is: define the rules, prepare the inputs, apply the calculation methodology, communicate the result, preserve trust, and resolve exceptions.

| Priority | Next slice | Why this priority | Impact | Effort |
|---:|---|---|---|---|
| 1 | Deal modeling | Defines the payout rules. Without this, Greenroom cannot know how to apply caps, recoups, overages, bonuses, or deduction order. This is the current prototype. | High | Medium |
| 2 | Expense readiness & cap mapping | Ensures the actual costs are complete, categorized, approved, and mapped to the approved deal rules before settlement. This is the missing bridge between deal terms and calculation. | High | Medium-High |
| 3 | 2am calculation walkthrough | Applies the approved rules to prepared inputs and explains the payout step by step for Mariana and the tour manager. This is the calculation methodology layer. | High | Medium-High |
| 4 | Post-show agent / TM summary | Shares the calculated result, assumptions, and caveats in a readable format for agent or tour manager review. | Medium-High | Medium |
| 5 | Audit trail | Protects trust when terms, expenses, recoups, or calculations change after approval or settlement. Important once the workflow becomes relied upon. | Medium | Medium |
| 6 | Dispute resolution | Handles exceptions after trust breaks: concessions, reissues, unresolved disputes, and follow-up ownership. | Medium | Medium |

The key next step is **expense readiness & cap mapping**. Deal modeling tells Greenroom the rules; expense readiness tells Greenroom which real costs those rules apply to. Only after those two pieces are reliable does the 2am calculation walkthrough have enough trusted inputs to calculate and explain the payout in-app.

I would leave PDF export out of the core MVP. It is a useful distribution format for the future Post-show agent / TM summary, but it should not become its own slice before the model and calculation workflow are validated.
