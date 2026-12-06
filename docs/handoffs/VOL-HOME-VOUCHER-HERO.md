# Homepage voucher hero — frontend handoff

- Scope: `HomeHero`, homepage hero CSS, RO/RU hero translations, and `public/images/homepage/holiday-voucher-hero-v4.webp`. The primary CTA links to the existing `#booking-form` section.
- The hero artwork contains no lettering. The seasonal headline, subtitle, voucher label and value, hearing-aid purchase condition, and validity are rendered as HTML over the image in Romanian and Russian for indexing and accessibility. The pictured blank voucher is an illustration of the offer, not an issued customer voucher.
- The Chișinău hearing-aid landing keeps its original photo and labels; its hero copy is now local to that page so homepage campaign changes do not alter it.
- Offer copy reflects the current booking flow: a free digital voucher worth 1,000 MDL as a one-time purchase discount after a confirmed online appointment, valid through 30 January 2027.
- API contract: unchanged. No backend or voucher issuance behavior was changed.
- Verification for the text-overlay revision: RO/RU HTML was checked in the local rendered pages; locale JSON parsed successfully; `git diff --check` passed; Chrome screenshots were reviewed at desktop (1440px) and mobile (390px). TypeScript checks and production build were not rerun for this revision.
- Backend decision: none for this frontend change. If the campaign terms or end date change, update the voucher service and public copy together.

The voucher text follows the angle of the photographed card. Its typography scales with the hero artwork, and the validity uses a fine rule to match the printed card. Reviewed locally in Chrome on RO desktop (1440px) and RU mobile (390px). API contract unchanged.
