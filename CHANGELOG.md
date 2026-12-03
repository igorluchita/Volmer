# Changelog

Formatul urmărește Semantic Versioning și păstrează intrările în ordine cronologică inversă.

## [Unreleased]

### Added

- Registru paginat pentru toate voucherele pe `/volmeradmin/validare/`, cu filtre de stare și momentul/persoana care l-a folosit; acces limitat server-side la rolurile cu `vouchers.validate`.
- Contract OpenAPI VolmerAdmin v1, client API TypeScript, proxy server-side same-origin și fixture de profil cu date exclusiv fictive.
- Profil client cu taburi operaționale/clinice și previzualizare locală a anamnezei, achiziției și conversiei unei probe.
- Documentație de arhitectură, securitate, integrare, operare, testare și handoff backend.

### Changed

- Dashboard-ul nu mai evidențiază probele cu termen trecut; înregistrările rămân păstrate. Alertele rămân doar pentru termenele din următoarele șapte zile.
- Categorii de client în UI; pentru registrul legacy, achiziția este aproximată din probele marcate `purchased` până când Django folosește tabelul dedicat aparatelor cumpărate.

### Pending

- Revizuirea și aprobarea contractului de către agentul backend, implementarea Django/PostgreSQL și integrarea de staging.
- Migrarea datelor și activarea backendului sunt blocate până la plan de migrare și aprobare explicită.
