# Appointment confirmation SMS integration

## Purpose

The booking form passes the visitor's selected Romanian or Russian locale with the existing appointment details. After the existing validation, availability check, and successful Google Calendar insert, the Calendar description carries a `Limba: ro` or `Limba: ru` line. The local Artificial OS application reads that event and may send a transactional confirmation through Volmer's Android company phone.

## Change boundaries

- Existing booking availability checks, Calendar commit, success response, and Telegram notification are unchanged.
- No public SMS webhook or direct connection from cPanel to the private office network was added.
- The site does not send an SMS itself. The local Windows application polls Calendar and controls the Android gateway.
- Locale is constrained to `ro` or `ru`; unsupported or missing locale fails request validation before booking.
- The appointment description already contains customer information. The new locale line is operational metadata and does not add new customer fields.
- Romanian and Russian booking and privacy copy now disclose that the submitted number may be used for a transactional confirmation SMS and describe local Volmer processing.

## Rollout

This change is local to the repository and has not been deployed. Release through the existing Volmer website workflow. Before enabling automatic SMS in Artificial OS, configure a read-only Google Calendar credential and the tested Traccar endpoint/token in its GUI. The application stores the activation time and only processes appointments created afterwards.

## Verification

The targeted booking unit test covers locale validation and Calendar description metadata. Run the repository's `npm test`, `npm run typecheck`, `npm run i18n:check`, and `npm run build` before preparing a website release. Do not interpret a successful Android HTTP submission as proof that the recipient received the SMS.

## Rollback

Pause automatic SMS in the Artificial OS GUI first. Reverting the site locale field requires reverting the form payload, server validation, Calendar description line, and translations as a single feature change. Existing booking and Telegram behavior does not depend on SMS delivery.
