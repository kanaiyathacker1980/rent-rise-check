# Rent Rise Check

Tells people who rent from a private landlord in England whether a rent increase notice follows the rules that began on 1 May 2026, what the important dates are, and what to say back.

- Checks the form, the two months' notice, the one-year wait and the start day.
- Writes a letter to the landlord that fits the result.
- Makes a calendar reminder for the last day the tribunal can receive a challenge.
- Compares the new rent with similar homes and puts them in the letter if they help.
- Runs entirely in the browser. Answers are not sent or saved, and the built site tells the browser to block any attempt to send them.

Try it: https://rent-rise-check.amplify.app

It is general information, not legal advice. It does not judge whether the amount is fair. Where the sources disagree, it says to get advice.

## Run it

Needs Node 24 or later.

```bash
npm install
npm run dev    # http://127.0.0.1:8097
npm test
npm run build
```

The rules are in `src/rules.ts`. [docs/design.md](docs/design.md) gives the source of each one.

## Licence

MIT
