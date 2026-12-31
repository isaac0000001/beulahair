# Seven-language storefront integration

Supported locale identifiers: `en`, `es`, `fr`, `de`, `it`, `pt`, `nl`.

## Implemented in this change
- Shared locale type, validation and browser preference persistence.
- Global language selector with seven localized navigation labels.
- Seven-locale product API selection, search and sort; missing product translations safely fall back to English and then Spanish.
- Seven-locale product detail rendering and localized featured-product and newsletter UI.
- Account language typing and locale-aware country names.
- Registration and authenticated preference API accept the supported locale set after the database migration is applied.

## Database release gate
Apply `database/migrations/024_seven_language_support.sql` to the intended production database only after:
1. confirming a current recoverable backup and restore procedure;
2. checking existing `preferred_language` values;
3. reviewing the migration in staging;
4. obtaining explicit production migration approval.

This migration does not auto-translate product content. Admins must supply/review translations. Missing locale content is intentionally served in English, then Spanish.

## Remaining translation content
The language selector and product catalog support all seven locales. Some long-form marketing and service pages still have EN/ES-authored copy and currently fall back to English for FR/DE/IT/PT/NL. These must be translated and reviewed before claiming complete seven-language content coverage.
