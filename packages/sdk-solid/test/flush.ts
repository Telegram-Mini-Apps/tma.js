import * as solid from 'solid-js';

/**
 * Applies pending signal updates. Solid 2 applies them in a microtask, while Solid 1 applies them
 * immediately and has no `flush` function.
 */
export function flush(): void {
  (solid as { flush?: () => void }).flush?.();
}
