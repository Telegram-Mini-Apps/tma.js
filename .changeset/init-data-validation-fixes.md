---
"@tma.js/init-data": patch
---

Harden init data validation:

- `expiresIn` must be a non-negative finite number, otherwise the validation functions throw `TypeError`. Previously, `NaN` or a negative value silently disabled the expiration check.
- The signature is checked before the expiration, so forged init data with an outdated `auth_date` produces `SignatureInvalidError` instead of `ExpiredError`.
- `InvalidInitDataError` no longer includes init data in its message. The value is still available in `data.value`.
