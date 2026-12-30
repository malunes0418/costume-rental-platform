# SnapCos: costume rental in the Philippines

## Overview
SnapCos (formerly CostumeStay) is a web marketplace where people rent costumes from shops across the Philippines. A renter picks the day they'll wear the costume. It arrives the day before and goes back the day after.

There are three sides to it:

- **Renters** find a costume that's free on their day, pay and send it back.
- **Shops** list their own costumes, approve bookings and get paid. Anyone can apply to open one, and the team approves each application.
- **The team** approves shops, checks flagged costumes, settles disputes, sends payouts and follows up on refunds.

`PRODUCT.md` has more on who it's for and how renting works.

## How the money works
- **The fee:** SnapCos keeps 10% of the rental and any extra fees, never of the courier. The team can change the rate.
- **Each shop chooses how it gets paid:** through SnapCos with PayMongo, or straight from the renter, who uploads a receipt. Without a PayMongo key, every shop takes receipts.
- **Deposits** are charged at checkout and go back after the return. They're off until the team turns them on.
- **Pro membership** is optional and costs ₱29 for 30 days. It doesn't renew by itself. Shops don't need it to list costumes or take bookings, and it doesn't change the fee.

## Core features
- **Booking by day:** browsing shows only the costumes free on the day you pick, and one cart can hold costumes from several shops.
- **Delivery:** couriers are arranged by hand or through Lalamove.
- **Four snaps:** photos when the costume is packed, arrived, sent back and checked. They help the team settle disputes.
- **Refunds and disputes:** renters and shops can both report a problem, and the team can split the deposit between them.
- **Chat:** renters and shops message each other live.
- **Notifications:** in the site and by email.
- **Reviews, wishlist and reports** on costumes and people.

## How it's built
A Turborepo monorepo with two apps:

1. **Backend (`apps/backend`):** an Express REST API in TypeScript, with Sequelize and MySQL. Socket.IO handles live chat. The API docs are generated from Zod schemas and shown in Swagger UI at `/api-docs`, except in production.
2. **Web (`apps/web`):** a Next.js App Router site with Tailwind CSS. Renters, shops and the team each get their own area. It works on phones and computers, and there is no separate mobile app.

People log in with an email and password or with Google. `README.md` covers setup.

## Design
The site is built from its own logo: a coral dress form, a snapping hand and a gold spark. Coral page tops are for renting, near-black ones for running a shop or working on the team. Headings are *Tilt Warp*, everything else is *Red Hat Text*, and there is only a light theme. The full system is in `DESIGN.md`.
