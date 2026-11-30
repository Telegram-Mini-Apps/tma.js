---
"@tma.js/sdk-react": major
---

Remove the `useLaunchParams`, `useRawLaunchParams`, `useRawInitData`, `useAndroidDeviceData` and `useAndroidDeviceDataFrom` hooks. Call `retrieveLaunchParams`, `retrieveRawLaunchParams`, `retrieveRawInitData`, `retrieveAndroidDeviceData` and `retrieveAndroidDeviceDataFrom` instead, e.g. `const [launchParams] = useState(retrieveLaunchParams)`.
