# Clinic Booking App

Patients book appointment slots from their phone. Staff see today's queue.

## Stack

- Next.js
- Supabase (database)
- Vercel (deployment)

## How we work

- Before any feature, show me a plan and wait for my yes. Write no code for it until then.
- Before committing to a technical choice, give me its trade-off in one line.

## Rules that must never break

### No double booking
- Two people must never get the same slot.
- Enforce this in the database, not in the screen. UI checks are a convenience, never the guarantee.
- When two people try for the same slot, one gets it and the other sees a clear message that it was just taken.

### No secrets in code
- No passwords, keys or API credentials in code or in git. Everything goes in environment variables.
- Never commit `.env` files. Only a `.env.example` with variable names and no values.
- Never put a secret in a `NEXT_PUBLIC_` variable: Next.js sends those to the browser.

## Design

- Mobile first: design for the phone, then adapt to larger screens.
- Buttons are big enough to tap easily with a thumb: at least 48px tall.
- Text is readable: at least 16px, with strong contrast.
