# BuckMe — Fan App

Unofficial GTA VI-inspired fictional banking simulator by PkLavc. No affiliation with Rockstar Games or Take-Two Interactive. No real money, no credentials, no external APIs or backend.

## Features
- Checking, unlimited virtual deposits, withdrawals, contact payments, Family Savings, goals, transaction history.
- Tap or hold either arrow; select $100–$1M increments. Whole fictional dollars use BigInt, persisted as strings.
- English / Portuguese, custom recipients, simulated profiles (one shared local balance).
- LocalStorage for balances and history; Service Worker Cache Storage for offline assets. Clearing site data or using another browser/device may reset or separate the data.
- Install through browser home-screen controls. HTTPS required.

## Deployment
Enable GitHub Pages for the repository, deploy from main / (root). App path: /fan-apps/buckme/. All URLs and the worker scope are relative to this folder.

## Visual references
- https://allthings.how/gta-6-buckme-family-savings/
- https://clutchbase.app/gta6/guides/gta-6-buck-me
- https://leonidaguide.gg/en/guides/gta-6-missione-mami-knows-best/

The artwork and animations are newly drawn in CSS/SVG, not original game assets. Contact list, additional deposits, milestone labels and profile switching are fan adaptations, not verified game parity.
