import type { Computed, DeepReadonly } from '@tma.js/sdk';
import { type Accessor, createSignal, getOwner, onCleanup } from 'solid-js';

/**
 * Options of the signal mirroring the computed value.
 *
 * `ownedWrite` lets Solid 2 accept writes during a component body or a computation: the value
 * changes outside Solid, e.g. when a component calls `backButton.show()` while rendering. Solid 1
 * ignores the option. The object is declared as a variable and has `name`, known to both versions,
 * so Solid 1 types accept it despite the unknown option.
 */
const SIGNAL_OPTIONS = { name: 'useComputed', ownedWrite: true };

/**
 * @returns Accessor to the value, updated whenever it changes. Inside a reactive owner, e.g.
 * a component, the subscription is removed when the owner is disposed.
 * @param computed - computed value, e.g. `backButton.isVisible` or `mainButton.state`.
 * @example
 * const isVisible = useComputed(backButton.isVisible);
 */
export function useComputed<T>(computed: Computed<T>): Accessor<DeepReadonly<T>> {
  // The value is wrapped, as both Solid versions treat functions passed to a signal specially:
  // Solid 1 calls a function passed to the setter, Solid 2 also calls a function passed as the
  // initial value.
  const [box, setBox] = createSignal<{ value: DeepReadonly<T> }>(
    { value: computed() },
    SIGNAL_OPTIONS,
  );
  const unsubscribe = computed.subscribe(value => setBox({ value }));
  getOwner() && onCleanup(unsubscribe);
  return () => box().value;
}
