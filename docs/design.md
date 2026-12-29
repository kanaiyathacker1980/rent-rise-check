# Rent Rise Check: design

**Who it is for:** a private renter in England who has just been told their rent is going up.

**Done looks like:** on a phone, in about two minutes, they know whether the notice follows the rules, the earliest date the rent could go up, the last day to act, and have a letter to send.

## The rules, and where each comes from
All read on 29 December 2026.

| Rule | Source |
|---|---|
| Since 1 May 2026 rent can only go up by notice on Form 4A, a tribunal decision, or a lower amount agreed after one of those | Housing Act 1988 s.13(4A); GOV.UK assured tenancy forms |
| The new rent starts at least two months after the notice is served | s.13(2)(a); Form 4A note A2 |
| Not within 52 weeks of the tenancy starting | s.13(2)(b); Form 4A note A3 |
| Not within 52 weeks of the last increase, or 53 weeks if 52 would land more than 6 days before the anniversary of the first increase since 11 February 2003 | s.13(2)(c), (3A), (3B); Form 4A note A3 |
| The new rent starts on the first day of a rent period | s.13(2); Form 4A note A4 |
| The tribunal must receive a challenge before the start date in the notice | s.13(4)(a); Form 4A 5.2 |
| The tribunal cannot make you pay more than the notice proposed; applying costs £47 | Form 4A 5.2; GOV.UK market rent page |

## Where the sources differ
Shelter says an increase under a rent review clause restarts the one-year wait. The Act only names notices and tribunal decisions. The app says to get advice in that case.

## What it will not do
- Say a notice is certainly valid. It says "we found no problem with the dates or the form".
- Judge whether the amount is a fair market rent.
- Cover Wales, Scotland, Northern Ireland, lodgers, council or housing association homes, farm workers' homes, or notices given before 1 May 2026. It says so and points to Shelter.
- Send or store what people type.

## Approaches considered
- **Fixed rules in the browser (chosen):** the same answer every time, each one tied to a source, private, free to run.
- **Ask an AI model whether the notice is valid:** easy to build, but it can be confidently wrong about dates and law.
- **A server that stores cases:** allows reminders by email, but means holding people's addresses. A calendar file does the job without that.
