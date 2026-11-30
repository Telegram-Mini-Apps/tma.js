import { safeParse } from 'valibot';

import { isIframe, telegramWindow, type TelegramWindow } from './env.js';
import { MiniAppsMessageSchema } from './events.js';
import {
  parseLaunchParams,
  saveLaunchParams,
  serializeLaunchParams,
  type LaunchParams,
} from './launch-params.js';
import { debugLog } from './logger.js';
import { getPostMessage, setPostMessage } from './post-event.js';
import type { MethodName, MethodParams } from './types/index.js';

/**
 * Mini Apps method call intercepted by `mockTelegramEnv`. Checking `name` narrows `params`.
 */
export type MockedMethodCall = {
  [M in MethodName]: {
    name: M;
    params: [MethodParams<M>] extends [never] ? undefined : MethodParams<M>;
  };
}[MethodName];

/**
 * Known method names. Calls of other methods are passed to the original transport without
 * calling `onMethod`, so the `MockedMethodCall` type stays sound. The `Record` type makes the
 * compiler check the list is complete.
 */
const KNOWN_METHODS: Record<MethodName, true> = {
  iframe_ready: true,
  iframe_will_reload: true,
  web_app_add_to_home_screen: true,
  web_app_biometry_get_info: true,
  web_app_biometry_open_settings: true,
  web_app_biometry_request_access: true,
  web_app_biometry_request_auth: true,
  web_app_biometry_update_token: true,
  web_app_check_home_screen: true,
  web_app_check_location: true,
  web_app_close: true,
  web_app_close_scan_qr_popup: true,
  web_app_data_send: true,
  web_app_device_storage_clear: true,
  web_app_device_storage_get_key: true,
  web_app_device_storage_save_key: true,
  web_app_exit_fullscreen: true,
  web_app_expand: true,
  web_app_hide_keyboard: true,
  web_app_invoke_custom_method: true,
  web_app_open_invoice: true,
  web_app_open_link: true,
  web_app_open_location_settings: true,
  web_app_open_popup: true,
  web_app_open_scan_qr_popup: true,
  web_app_open_tg_link: true,
  web_app_read_text_from_clipboard: true,
  web_app_ready: true,
  web_app_request_chat: true,
  web_app_request_content_safe_area: true,
  web_app_request_emoji_status_access: true,
  web_app_request_file_download: true,
  web_app_request_fullscreen: true,
  web_app_request_location: true,
  web_app_request_phone: true,
  web_app_request_safe_area: true,
  web_app_request_theme: true,
  web_app_request_viewport: true,
  web_app_request_write_access: true,
  web_app_secure_storage_clear: true,
  web_app_secure_storage_get_key: true,
  web_app_secure_storage_restore_key: true,
  web_app_secure_storage_save_key: true,
  web_app_send_prepared_message: true,
  web_app_set_background_color: true,
  web_app_set_bottom_bar_color: true,
  web_app_set_emoji_status: true,
  web_app_set_header_color: true,
  web_app_setup_back_button: true,
  web_app_setup_closing_behavior: true,
  web_app_setup_main_button: true,
  web_app_setup_secondary_button: true,
  web_app_setup_settings_button: true,
  web_app_setup_swipe_behavior: true,
  web_app_share_to_story: true,
  web_app_start_accelerometer: true,
  web_app_start_device_orientation: true,
  web_app_start_gyroscope: true,
  web_app_stop_accelerometer: true,
  web_app_stop_device_orientation: true,
  web_app_stop_gyroscope: true,
  web_app_switch_inline_query: true,
  web_app_toggle_orientation_lock: true,
  web_app_trigger_haptic_feedback: true,
};

export interface MockTelegramEnvOptions {
  /**
   * Launch parameters to mock. They are saved in the session storage, so the launch parameters
   * retrieving functions return them.
   */
  launchParams?: string | URLSearchParams | LaunchParams;
  /**
   * Function called whenever the mini app calls a Mini Apps method. Use `emitEvent` to respond
   * to the call as the Telegram client would do. Calls of methods missing in the `Methods` type
   * are passed to the original transport without calling this function.
   * @param call - called method name and its parameters.
   * @param next - function passing the call to the original transport, if there is one.
   */
  onMethod?: (call: MockedMethodCall, next: VoidFunction) => void;
}

/**
 * Mocks the environment to imitate the Telegram client.
 *
 * Use it to develop the app outside Telegram, or to intercept method calls in Telegram, for
 * example, to fix a client not responding to some method.
 *
 * Outside iframes, calls are intercepted by defining `window.TelegramWebviewProxy`, so method
 * calls performed by other libraries (e.g. the official SDK) are intercepted too. In Telegram Web
 * (iframe), only calls performed by this package are intercepted.
 * @param options - mock options.
 * @returns Function reverting the mocked method calls handling. Launch parameters stay saved.
 * When mocking several times, revert in the reverse order.
 * @example
 * mockTelegramEnv({
 *   launchParams: {
 *     tgWebAppPlatform: 'tdesktop',
 *     tgWebAppVersion: '9.0',
 *     tgWebAppThemeParams: { bg_color: '#ffffff' },
 *   },
 *   onMethod({ name }) {
 *     if (name === 'web_app_request_theme') {
 *       emitEvent('theme_changed', { theme_params: { bg_color: '#ffffff' } });
 *     }
 *   },
 * });
 */
export function mockTelegramEnv(
  { launchParams, onMethod }: MockTelegramEnvOptions = {},
): VoidFunction {
  if (launchParams) {
    const query = typeof launchParams === 'string' || launchParams instanceof URLSearchParams
      ? launchParams.toString()
      : serializeLaunchParams(launchParams);
    // Throws if the launch parameters are invalid.
    parseLaunchParams(query);
    saveLaunchParams(query);
  }

  if (isIframe()) {
    // In Telegram Web, without a handler, there is nothing to intercept.
    if (!onMethod) {
      return () => undefined;
    }
    const original = getPostMessage();
    return setPostMessage((message, targetOrigin) => {
      const next = () => original(message, targetOrigin);
      const call = safeParse(MiniAppsMessageSchema, message);
      if (!call.success) {
        return next();
      }
      handle(onMethod, call.output.eventType, call.output.eventData, next);
    });
  }

  const w = telegramWindow();
  const original = w.TelegramWebviewProxy;
  const proxy: TelegramWindow['TelegramWebviewProxy'] = {
    postEvent(eventType, eventData) {
      const next = () => original && original.postEvent(eventType, eventData);
      onMethod
        ? handle(onMethod, eventType, eventData ? JSON.parse(eventData) : undefined, next)
        : next();
    },
  };
  w.TelegramWebviewProxy = proxy;
  debugLog('Environment was mocked');

  return () => {
    if (w.TelegramWebviewProxy === proxy) {
      original ? (w.TelegramWebviewProxy = original) : delete w.TelegramWebviewProxy;
    }
  };
}

/**
 * Passes a known method call to `onMethod`, and an unknown one to the original transport.
 */
function handle(
  onMethod: NonNullable<MockTelegramEnvOptions['onMethod']>,
  name: string,
  params: unknown,
  next: VoidFunction,
): void {
  Object.hasOwn(KNOWN_METHODS, name)
    // The official SDK and this package pass an empty string for methods without parameters.
    ? onMethod({ name, params: params === '' ? undefined : params } as MockedMethodCall, next)
    : next();
}
