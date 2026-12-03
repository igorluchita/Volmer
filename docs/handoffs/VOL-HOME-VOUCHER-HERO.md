# Homepage voucher hero — frontend handoff

- Scope: `HomeHero`, homepage hero CSS, RO/RU hero translations, and the generated `public/images/homepage/hero-voucher.webp` asset. The primary CTA links to the existing `#booking-form` section.
- The image depicts a stylized gift voucher with a gold ribbon and bow. The brand, value, and offer label are HTML text placed over the image so both locales stay readable; it is an illustration of the offer, not an issued customer voucher.
- The Chișinău hearing-aid landing keeps its original photo and labels; its hero copy is now local to that page so homepage campaign changes do not alter it.
- Offer copy reflects the current booking flow: a free digital voucher worth 1,000 MDL as a one-time purchase discount after a confirmed online appointment, valid through 30 January 2027.
- API contract: unchanged. No backend or voucher issuance behavior was changed.
- Verification: RO/RU translation parity, TypeScript, production build, and local desktop/mobile visual review.
- Backend decision: none for this frontend change. If the campaign terms or end date change, update the voucher service and public copy together.
