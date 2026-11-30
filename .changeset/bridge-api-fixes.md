---
"@tma.js/bridge": major
---

Finalize the API before the stable release.

- Rename `OnOptions` to `OnEventOptions` and `captureSameReq` to `captureSameRequest`.
- `createPostEvent` accepts an options object: `createPostEvent(version, { onUnsupported?: 'throw' | 'warn' | fn })`. The `'strict'` and `'non-strict'` modes are renamed to `'throw'` and `'warn'`.
- Add `safeDecodeStartParam` and `safeDecodeBase64Url`. `decodeStartParam` and `decodeBase64Url` throw the new `InvalidStartParamError` and `InvalidBase64UrlError` instead of native errors, the original error is in `cause`.
- Remove `isSafeToCreateStartParam`, use `safeCreateStartParam(value).ok`. `createStartParam` throws `TypeError` if the value can't be converted to JSON, e.g. it is `undefined`.
- `LaunchParams.tgWebAppDefaultColors` has the new `DefaultColors` type instead of `ThemeParams`.
- `MockedMethodCall` no longer includes calls of unknown methods, so checking `call.name` narrows `call.params`. `mockTelegramEnv` passes unknown method calls to the original transport without calling `onMethod`.
- `onAnyEvent` listeners receive only events from the `Events` type, so checking `event.name` narrows `event.payload`.
- `InvalidLaunchParamsError` no longer includes the launch parameters, which contain init data, in its message. The value is still available in `data.value`.
- Fix a listener re-added to the same event during the event dispatch being lost, along with the event handling globals.
- Fix aborting the signal of a fired once listener removing a later subscription of the same listener. Adding the same listener twice keeps the first subscription and returns its removing function.
