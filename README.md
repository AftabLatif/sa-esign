# SA E-Sign

Own e-signature system for SA Travel & Visa Consultancy and SA Tech Services.

- Cloudflare Worker (`src/worker.js`) + D1 database (`sa-esign-db`, binding `DB`)
- 8 agreement templates: Umrah, visa service, ticketing, payment receipt, refund policy, tech service contract, hosting, invoice acceptance
- Secure unique client link, mobile signature, signed PDF, audit trail
- Admin password is set by the owner at first setup; no secrets in this repo

Deploy: Cloudflare Workers Builds from this repo (`wrangler deploy`).
