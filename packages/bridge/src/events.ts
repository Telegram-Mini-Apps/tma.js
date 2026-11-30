import {
  boolean,
  type GenericSchema,
  looseObject,
  nullish,
  number,
  optional,
  parse,
  parseJson,
  pipe,
  safeParse,
  string,
  transform,
  unknown,
} from 'valibot';

import { isIframe, telegramWindow } from './env.js';
import { debugLog, getLogger } from './logger.js';
import { ThemeParamsSchema } from './theme-params.js';
import type {
  AnyEventListener,
  EventListener,
  EventListenerPayload,
  EventName,
  EventPayload,
} from './types/index.js';
import { composeFn, ensureObject, mergeOnAssign, type Restore } from './window-hooks.js';

export interface OnEventOptions {
  /**
   * Remove the listener after the first call.
   */
  once?: boolean;
  /**
   * Signal removing the listener when aborted.
   */
  signal?: AbortSignal;
}

/**
 * Arguments following the event name when emitting the event.
 */
export type EmitEventArgs<E extends EventName> = [EventPayload<E>] extends [never]
  ? []
  : [payload: EventPayload<E>];

type Listener = (payload: any) => void;

interface Subscription {
  /**
   * Removes the listener. Does nothing if the listener was already removed.
   */
  off: VoidFunction;
  once: boolean;
}

/**
 * Event name to its listeners.
 */
const listeners = new Map<string, Map<Listener, Subscription>>();
const anyListeners = new Map<AnyEventListener, Subscription>();
let restoreWindow: Restore | undefined;

/**
 * Known event names. `onAnyEvent` listeners receive only these events, so their types stay sound.
 * The `Record` type makes the compiler check the list is complete.
 */
const KNOWN_EVENTS: Record<EventName, true> = {
  accelerometer_changed: true,
  accelerometer_failed: true,
  accelerometer_started: true,
  accelerometer_stopped: true,
  back_button_pressed: true,
  biometry_auth_requested: true,
  biometry_info_received: true,
  biometry_token_updated: true,
  clipboard_text_received: true,
  content_safe_area_changed: true,
  custom_method_invoked: true,
  device_orientation_changed: true,
  device_orientation_failed: true,
  device_orientation_started: true,
  device_orientation_stopped: true,
  device_storage_cleared: true,
  device_storage_failed: true,
  device_storage_key_received: true,
  device_storage_key_saved: true,
  emoji_status_access_requested: true,
  emoji_status_failed: true,
  emoji_status_set: true,
  file_download_requested: true,
  fullscreen_changed: true,
  fullscreen_failed: true,
  gyroscope_changed: true,
  gyroscope_failed: true,
  gyroscope_started: true,
  gyroscope_stopped: true,
  home_screen_added: true,
  home_screen_checked: true,
  home_screen_failed: true,
  invoice_closed: true,
  location_checked: true,
  location_requested: true,
  main_button_pressed: true,
  phone_requested: true,
  popup_closed: true,
  prepared_message_failed: true,
  prepared_message_sent: true,
  qr_text_received: true,
  reload_iframe: true,
  requested_chat_failed: true,
  requested_chat_sent: true,
  safe_area_changed: true,
  scan_qr_popup_closed: true,
  secondary_button_pressed: true,
  secure_storage_cleared: true,
  secure_storage_failed: true,
  secure_storage_key_received: true,
  secure_storage_key_restored: true,
  secure_storage_key_saved: true,
  set_custom_style: true,
  settings_button_pressed: true,
  theme_changed: true,
  viewport_changed: true,
  visibility_changed: true,
  write_access_requested: true,
};

/**
 * Schema of a message sent by Telegram Web clients via `window.postMessage`.
 */
export const MiniAppsMessageSchema = pipe(
  string(),
  parseJson(),
  looseObject({ eventData: optional(unknown()), eventType: string() }),
);

/**
 * Validates event payloads and fixes known issues of the payloads sent by some Telegram clients.
 */
const payloadSchemas: { [E in EventName]?: GenericSchema<unknown, EventListenerPayload<E>> } = {
  clipboard_text_received: looseObject({
    data: nullish(string()),
    req_id: string(),
  }),
  custom_method_invoked: looseObject({
    error: optional(string()),
    req_id: string(),
    result: optional(unknown()),
  }),
  popup_closed: pipe(
    nullish(looseObject({ button_id: nullish(string()) })),
    transform(data => (data && typeof data.button_id === 'string' ? { button_id: data.button_id } : {})),
  ),
  theme_changed: looseObject({ theme_params: ThemeParamsSchema }),
  viewport_changed: nullish(
    looseObject({
      height: number(),
      is_expanded: boolean(),
      is_state_stable: boolean(),
      width: nullish(number(), () => window.innerWidth),
    }),
    // macOS client sends null instead of the payload.
    () => ({
      height: window.innerHeight,
      is_expanded: true,
      is_state_stable: true,
      width: window.innerWidth,
    }),
  ),
};

function callListener(listener: (value: any) => void, value: unknown): void {
  try {
    listener(value);
  } catch (e) {
    getLogger().error('An event listener threw an error:', e);
  }
}

function callListeners<L>(map: Map<L, Subscription>, value: unknown): void {
  // Copying the entries, so listeners added or removed during the call don't affect it.
  [...map].forEach(([listener, subscription]) => {
    // The listener was removed or re-added by another listener.
    if (map.get(listener) !== subscription) {
      return;
    }
    subscription.once && subscription.off();
    callListener(listener as (value: unknown) => void, value);
  });
}

/**
 * Processes an event received from the Telegram client.
 */
function receiveEvent(name: string, data?: unknown): void {
  const schema = payloadSchemas[name as EventName];
  let payload: unknown;
  try {
    payload = schema ? parse(schema, data) : data;
  } catch (e) {
    getLogger().error(`Unable to process the "${name}" event payload:`, data, e);
    return;
  }
  debugLog('Event received:', name, payload);

  const eventListeners = listeners.get(name);
  eventListeners && callListeners(eventListeners, payload);
  Object.hasOwn(KNOWN_EVENTS, name) && callListeners(anyListeners, { name, payload });
  uninstallIfIdle();
}

function onMessage(event: MessageEvent): void {
  if (event.source !== window.parent) {
    return;
  }
  // Messages may be sent by any other code. We are ignoring unknown ones.
  const message = safeParse(MiniAppsMessageSchema, event.data);
  message.success && receiveEvent(message.output.eventType, message.output.eventData);
}

/**
 * Starts receiving events from the Telegram client.
 *
 * Native clients call one of `window.Telegram.WebView.receiveEvent`,
 * `window.TelegramGameProxy.receiveEvent` or `window.TelegramGameProxy_receiveEvent`. Web
 * clients post messages to the window. The official SDK defines the same functions, so they
 * are composed to keep both working regardless of which one was loaded first.
 */
function install(): Restore {
  const w = telegramWindow() as unknown as Record<string, any>;
  const restores: Restore[] = [
    ensureObject(w, 'Telegram'),
    ensureObject(w.Telegram, 'WebView'),
    mergeOnAssign(w.Telegram, 'WebView'),
    composeFn(w.Telegram.WebView, 'receiveEvent', receiveEvent),
    ensureObject(w, 'TelegramGameProxy'),
    mergeOnAssign(w, 'TelegramGameProxy'),
    composeFn(w.TelegramGameProxy, 'receiveEvent', receiveEvent),
    composeFn(w, 'TelegramGameProxy_receiveEvent', receiveEvent),
  ];
  window.addEventListener('message', onMessage);

  return () => {
    window.removeEventListener('message', onMessage);
    restores.reverse().forEach(restore => restore());
  };
}

function installIfNeeded(): void {
  restoreWindow ||= install();
}

function uninstallIfIdle(): void {
  if (restoreWindow && !listeners.size && !anyListeners.size) {
    restoreWindow();
    restoreWindow = undefined;
  }
}

/**
 * Adds the listener to the map.
 * @param map - map to add the listener to.
 * @param listener - listener to add.
 * @param options - subscription options.
 * @param onRemove - function called after the listener is removed from the map.
 * @returns Function removing the listener.
 */
function subscribe<L>(
  map: Map<L, Subscription>,
  listener: L,
  { once = false, signal }: OnEventOptions,
  onRemove?: VoidFunction,
): VoidFunction {
  const existing = map.get(listener);
  if (existing) {
    return existing.off;
  }
  if (signal && signal.aborted) {
    return () => undefined;
  }

  const subscription: Subscription = {
    off() {
      signal && signal.removeEventListener('abort', subscription.off);
      if (map.get(listener) === subscription) {
        map.delete(listener);
        onRemove && onRemove();
        uninstallIfIdle();
      }
    },
    once,
  };
  installIfNeeded();
  map.set(listener, subscription);
  signal && signal.addEventListener('abort', subscription.off);
  return subscription.off;
}

/**
 * Adds a listener of the specified Mini Apps event. Adding the same listener twice has no
 * effect, the call returns the function removing the existing listener.
 * @param event - event name.
 * @param listener - event listener.
 * @param options - additional options.
 * @returns Function removing the listener.
 * @see https://docs.telegram-mini-apps.com/platform/events
 */
export function onEvent<E extends EventName>(
  event: E,
  listener: EventListener<E>,
  options: OnEventOptions = {},
): VoidFunction {
  const map = listeners.get(event) || new Map<Listener, Subscription>();
  const off = subscribe(map, listener as Listener, options, () => {
    !map.size && listeners.get(event) === map && listeners.delete(event);
  });
  map.size && listeners.set(event, map);
  return off;
}

/**
 * Removes a listener of the specified Mini Apps event.
 * @param event - event name.
 * @param listener - event listener.
 */
export function offEvent<E extends EventName>(event: E, listener: EventListener<E>): void {
  listeners.get(event)?.get(listener as Listener)
    ?.off();
}

/**
 * Adds a listener of all known Mini Apps events. Events missing in the `Events` type are not
 * passed to the listener. Adding the same listener twice has no effect, the call returns the
 * function removing the existing listener.
 * @param listener - events listener.
 * @param options - additional options.
 * @returns Function removing the listener.
 */
export function onAnyEvent(
  listener: AnyEventListener,
  options: OnEventOptions = {},
): VoidFunction {
  return subscribe(anyListeners, listener, options);
}

/**
 * Removes a listener of all Mini Apps events.
 * @param listener - events listener.
 */
export function offAnyEvent(listener: AnyEventListener): void {
  anyListeners.get(listener)?.off();
}

/**
 * Removes all event listeners and stops receiving events from the Telegram client.
 */
export function offAll(): void {
  [...listeners.values()].forEach(map => [...map.values()].forEach(({ off }) => off()));
  [...anyListeners.values()].forEach(({ off }) => off());
}

/**
 * Emits an event as if it was sent by the Telegram client. Use it to imitate the Telegram
 * client, for example, in the `mockTelegramEnv` function `onMethod` option.
 *
 * The event is delivered the same way a real Telegram client would deliver it, so other
 * libraries (e.g. the official SDK) receive it too.
 * @param event - event name.
 * @param args - event payload.
 */
export function emitEvent<E extends EventName>(event: E, ...args: EmitEventArgs<E>): void {
  const [eventData] = args as [unknown?];
  const receive = telegramWindow().Telegram?.WebView?.receiveEvent;
  if (!isIframe() && typeof receive === 'function') {
    receive(event, eventData);
    return;
  }
  window.dispatchEvent(new MessageEvent('message', {
    data: JSON.stringify({ eventData, eventType: event }),
    source: window.parent,
  }));
}
