---
"@tma.js/sdk": major
---

Finalize the API before the stable release.

- `miniApp.close` accepts an options object: `close(true)` → `close({ returnBack: true })`.
- Bottom buttons validate their params like the official SDK: the text is trimmed and limited to 64 characters, it can be empty only if the button has an icon, the custom emoji identifier must have 10-20 digits. Colors are accepted in any format supported by `toRGB`, `null` resets a color to the default one. Add `safeSetParams`, `safeSetText`, `safeSetBgColor`, `safeSetTextColor` and `safeSetIconCustomEmojiId` returning `InvalidArgumentsError` or `InvalidColorError`. Add the `BottomButtonParams`, `BottomButtonParamsError` and `MiniAppCloseOptions` types.
- `openLink`, `openTelegramLink` and `invoice.openUrl` accept only `http:` and `https:` URLs, like the official SDK, and resolve relative URLs against the current location.
- `unmount()` called during an async mount (viewport, biometry, locationManager) aborts the mount requests and rejects the mount promise with `AbortError`. Previously, `isMounting()` could stay `true` forever, and the promise resolved as if the mount succeeded.
