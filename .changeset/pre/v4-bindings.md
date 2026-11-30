---
"@tma.js/sdk-react": major
"@tma.js/sdk-vue": major
"@tma.js/sdk-solid": major
"@tma.js/sdk-svelte": major
---

Move to `@tma.js/sdk` v4, see its changelog for the SDK changes. Replace `useSignal(signal)` with `useComputed(computed)`, which accepts only a `Computed` from the SDK and returns a `DeepReadonly<T>` value.

Move `@tma.js/sdk` from `dependencies` to `peerDependencies`, install it next to the binding. This guarantees a single copy of the SDK, whose components are singletons with their own state.

- React: `useComputed` is built on `useSyncExternalStore`. Remove `useLaunchParams`, `useRawLaunchParams`, `useRawInitData`, `useAndroidDeviceData` and `useAndroidDeviceDataFrom`, call the corresponding `retrieve*` functions of the SDK instead. Launch params have the `LaunchParams` type with a raw `tgWebAppData` string, the camel-cased form is removed. Drop React 17 support, the peer dependency is `^18 || ^19`.
- Vue: returns `Readonly<Ref<T>>` built on `shallowRef` and works in any effect scope. It doesn't subscribe during server rendering. The peer dependency is `vue ^3.2`.
- Solid: works outside components. Function values are no longer treated as updaters.
- Svelte: returns a `Readable` instead of a `Writable`, subscribes lazily and works anywhere. The peer dependency is `svelte ^3 || ^4 || ^5`.
