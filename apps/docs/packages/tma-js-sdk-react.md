---
outline: [ 2, 3 ]
---

# @tma.js/sdk-react

<p style="display: inline-flex; gap: 8px">
  <a href="https://npmjs.com/package/@tma.js/sdk-react">
    <img src="https://img.shields.io/npm/v/@tma.js/sdk-react?logo=npm"/>
  </a>
  <a href="https://github.com/Telegram-Mini-Apps/tma.js/tree/master/packages/sdk-react">
    <img src="https://img.shields.io/badge/source-black?logo=github"/>
  </a>
</p>

React bindings for [@tma.js/sdk](./tma-js-sdk.md). The package provides hooks connecting SDK
components and launch parameters to React components.

::: tip
The package extends [@tma.js/sdk](./tma-js-sdk.md), so it is recommended to review the SDK
documentation first.
:::

::: info Upgrading from 3.x?
See [Migrating from 3.x](./tma-js-sdk-react/migrate-from-v3.md).
:::

## Installation

The package requires [@tma.js/sdk](./tma-js-sdk.md) and `react` 18 or 19 as peer dependencies.

::: code-group

```bash [pnpm]
pnpm i @tma.js/sdk @tma.js/sdk-react
```

```bash [npm]
npm i @tma.js/sdk @tma.js/sdk-react
```

```bash [yarn]
yarn add @tma.js/sdk @tma.js/sdk-react
```

:::

::: info
The package re-exports everything from [@tma.js/sdk](./tma-js-sdk.md), so you can import both
the SDK and the hooks from `@tma.js/sdk-react`. The SDK is a peer dependency, so the
application always has a single copy of it: its components are singletons with their own state.
:::

## Usage

Initialize the SDK and mount the components you use before rendering the application. Then read
the components state in React components using [useComputed](#usecomputed).

:::code-group

```tsx [index.tsx]
import ReactDOM from 'react-dom/client';
import { init, backButton } from '@tma.js/sdk-react';

import { BackButton } from './BackButton.js';

// Initialize the SDK.
init();

// Mount the Back Button, so it works with its actual state.
backButton.mount();

ReactDOM
  .createRoot(document.getElementById('root')!)
  .render(<BackButton/>);
```

```tsx [BackButton.tsx]
import { useEffect } from 'react';
import { backButton, useComputed } from '@tma.js/sdk-react';

/**
 * Component controlling the Back Button visibility.
 */
export function BackButton() {
  const isVisible = useComputed(backButton.isVisible);

  useEffect(() => {
    console.log('The button is', isVisible ? 'visible' : 'hidden');
  }, [isVisible]);

  useEffect(() => {
    backButton.show();
    return () => {
      backButton.hide();
    };
  }, []);

  return null;
}
```

:::

## Hooks

### `useComputed`

Reactive values of SDK components, like `backButton.isVisible` or `mainButton.state`, are
computed values (the `Computed` type). Calling such a value returns its current state, and its
`subscribe` method tracks changes.

`useComputed` returns the current value and re-renders the component whenever it changes.

```tsx
import { backButton, mainButton, useComputed } from '@tma.js/sdk-react';

function BackButtonStatus() {
  const isVisible = useComputed(backButton.isVisible);
  return <p>Back button is {isVisible ? 'visible' : 'hidden'}</p>;
}

function MainButtonText() {
  const { text } = useComputed(mainButton.state);
  return <p>Main button text: {text}</p>;
}
```

The hook accepts only computed values provided by the SDK. To store your own reactive state, use
React state or any state management library.

The hook is based on React's `useSyncExternalStore`. The optional second argument is a function
returning the value used during server rendering and hydration. By default, the computed value
itself is used.

```tsx
const isVisible = useComputed(backButton.isVisible, () => false);
```

## Launch Parameters and Device Data

The package provides no hooks for launch parameters and Android device data. Functions like
`retrieveLaunchParams`, `retrieveRawInitData` and `retrieveAndroidDeviceData` are synchronous, and
their results don't change while the app is running, so call them directly. To compute the value
once per component, pass the function to `useState`:

```tsx
import { useState } from 'react';
import { retrieveLaunchParams } from '@tma.js/sdk-react';

function Component() {
  const [launchParams] = useState(retrieveLaunchParams);
  return <p>Platform: {launchParams.tgWebAppPlatform}</p>;
}
```

::: warning
These functions read the browser environment. With server rendering, call them only on the
client, e.g. in `useEffect`.
:::

::: tip
`tgWebAppData` is init data in the raw format. Pass it to your server to authorize the user. To
work with parsed init data, use the SDK [initData](./tma-js-sdk/features/init-data.md) component.
:::
