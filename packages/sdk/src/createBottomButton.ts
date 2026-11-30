import { err, ok, type Result, type RGB, throwing } from '@tma.js/bridge';

import { type ButtonComponent, type ButtonClickEvent, createButton, removeUndefined } from './button.js';
import { safeToRGB } from './colors.js';
import type { AnyColor } from './components/miniApp/types.js';
import { InvalidArgumentsError, type InvalidColorError } from './errors.js';
import { isMethodSupported, isParamSupported, requireMethod } from './globals.js';
import {
  throwingWithIsSupported,
  type WithIsSupported,
  type WithSupports,
  withIsSupported,
} from './is-supported.js';
import { type Computed, computed, computedPick, type SubscribeFn } from './store.js';

export interface BottomButtonState {
  /**
   * Background color. If omitted, the Telegram client default is used.
   */
  bgColor?: RGB;
  hasShineEffect: boolean;
  /**
   * Identifier of the custom emoji displayed alongside the button text.
   * @since Mini Apps v9.5
   */
  iconCustomEmojiId?: string;
  isEnabled: boolean;
  isLoaderVisible: boolean;
  isVisible: boolean;
  text: string;
  /**
   * Text color. If omitted, the Telegram client default is used.
   */
  textColor?: RGB;
}

/**
 * Button parameters released later than the button itself.
 */
export type BottomButtonFeature = 'hasShineEffect' | 'iconCustomEmojiId';

/**
 * Parameters accepted by `setParams`.
 */
export type BottomButtonParams<S extends BottomButtonState> =
  & Partial<Omit<S, 'bgColor' | 'iconCustomEmojiId' | 'textColor'>>
  & {
    /**
     * Background color in any format supported by `toRGB`. Pass `null` to reset it to the
     * default one.
     */
    bgColor?: AnyColor | null;
    /**
     * Identifier of the custom emoji displayed alongside the button text. Pass `null` or an empty
     * string to remove the icon.
     * @since Mini Apps v9.5
     */
    iconCustomEmojiId?: string | null;
    /**
     * Text, 0-64 characters after trimming. It can be empty only if the button has an icon.
     */
    text?: string;
    /**
     * Text color in any format supported by `toRGB`. Pass `null` to reset it to the default one.
     */
    textColor?: AnyColor | null;
  };

/**
 * Error returned when bottom button parameters are invalid.
 */
export type BottomButtonParamsError = InvalidArgumentsError | InvalidColorError;

type SafeColorSetter = (color: AnyColor | null) => Result<InvalidColorError, void>;

/**
 * Base API of buttons displayed at the bottom of the mini app.
 *
 * All the setters throw:
 * - `NotInitializedError` if the SDK is not initialized;
 * - `MethodUnsupportedError` if the button is unsupported;
 * - `MethodParameterUnsupportedError` if the passed parameter is unsupported. Use
 * `setParams.supports` to check it;
 * - `NotMountedError` if the button is not mounted.
 *
 * Setters validating their arguments have `safe` versions returning the validation error
 * instead of throwing it.
 */
export interface BottomButton<S extends BottomButtonState> extends ButtonComponent<S> {
  /**
   * The background color, or the default one if it was not set.
   */
  bgColor: Computed<RGB>;
  disable: () => void;
  disableShineEffect: WithIsSupported<() => void>;
  enable: () => void;
  enableShineEffect: WithIsSupported<() => void>;
  hasShineEffect: Computed<boolean>;
  hide: () => void;
  hideLoader: () => void;
  iconCustomEmojiId: Computed<string | undefined>;
  isEnabled: Computed<boolean>;
  isLoaderVisible: Computed<boolean>;
  isVisible: Computed<boolean>;
  /**
   * Sets the background color.
   * @param color - color in any format supported by `toRGB`, or `null` to reset it to the
   * default one.
   * @returns `InvalidColorError` if the color has an unknown format.
   */
  safeSetBgColor: SafeColorSetter;
  /**
   * Sets the custom emoji displayed alongside the button text.
   * @param id - custom emoji identifier, or `null` to remove the icon.
   * @returns `InvalidArgumentsError` if the identifier is invalid, or the button has no text
   * and the icon is removed.
   * @since Mini Apps v9.5
   */
  safeSetIconCustomEmojiId: WithIsSupported<
    (id: string | null) => Result<InvalidArgumentsError, void>
  >;
  /**
   * Updates several button parameters at once. Undefined values are ignored.
   * @returns `InvalidArgumentsError` if the text or the custom emoji identifier is invalid, or
   * `InvalidColorError` if a color has an unknown format.
   * @example
   * mainButton.safeSetParams({ text: 'Submit', isVisible: true, bgColor: null });
   * mainButton.safeSetParams.supports('iconCustomEmojiId'); // true since Mini Apps v9.5
   */
  safeSetParams: WithSupports<
    (params: BottomButtonParams<S>) => Result<BottomButtonParamsError, void>,
    BottomButtonFeature
  >;
  /**
   * Sets the button text.
   * @param text - text, 0-64 characters after trimming. It can be empty only if the button has
   * an icon.
   * @returns `InvalidArgumentsError` if the text is invalid.
   */
  safeSetText: (text: string) => Result<InvalidArgumentsError, void>;
  /**
   * Sets the text color.
   * @param color - color in any format supported by `toRGB`, or `null` to reset it to the
   * default one.
   * @returns `InvalidColorError` if the color has an unknown format.
   */
  safeSetTextColor: SafeColorSetter;
  /**
   * Throwing version of `safeSetBgColor`.
   * @throws {InvalidColorError} The color has an unknown format.
   */
  setBgColor: (color: AnyColor | null) => void;
  /**
   * Throwing version of `safeSetIconCustomEmojiId`.
   * @throws {InvalidArgumentsError} The identifier is invalid, or the button has no text and the
   * icon is removed.
   * @since Mini Apps v9.5
   */
  setIconCustomEmojiId: WithIsSupported<(id: string | null) => void>;
  /**
   * Throwing version of `safeSetParams`.
   * @throws {InvalidArgumentsError} The text or the custom emoji identifier is invalid.
   * @throws {InvalidColorError} A color has an unknown format.
   * @example
   * mainButton.setParams({ text: 'Submit', isVisible: true, isEnabled: false });
   * mainButton.setParams.supports('iconCustomEmojiId'); // true since Mini Apps v9.5
   */
  setParams: WithSupports<(params: BottomButtonParams<S>) => void, BottomButtonFeature>;
  /**
   * Throwing version of `safeSetText`.
   * @throws {InvalidArgumentsError} The text is invalid.
   */
  setText: (text: string) => void;
  /**
   * Throwing version of `safeSetTextColor`.
   * @throws {InvalidColorError} The color has an unknown format.
   */
  setTextColor: (color: AnyColor | null) => void;
  show: () => void;
  showLoader: () => void;
  text: Computed<string>;
  /**
   * The text color, or the default one if it was not set.
   */
  textColor: Computed<RGB>;
}

export interface CreateBottomButtonOptions<S extends BottomButtonState> {
  clickEvent: ButtonClickEvent;
  defaultBgColor: () => RGB;
  defaultTextColor: () => RGB;
  initialState: S;
  method: 'web_app_setup_main_button' | 'web_app_setup_secondary_button';
  name: string;
  /**
   * Changes sources the default colors depend on.
   */
  sources: SubscribeFn[];
  /**
   * @returns Additional method parameters.
   */
  toParams?: (state: S) => object;
}

const MAX_TEXT_LENGTH = 64;
const CUSTOM_EMOJI_ID = /^\d{10,20}$/;

/**
 * Creates the base of a bottom button component.
 * @internal
 */
export function createBottomButton<S extends BottomButtonState>({
  defaultBgColor,
  defaultTextColor,
  toParams,
  ...options
}: CreateBottomButtonOptions<S>) {
  // True if the color was set at least once. Unset colors are not sent, so the Telegram client
  // uses its defaults. But when a set color is reset, the client must receive the default color
  // explicitly, otherwise it keeps the previous one.
  const colorsSet = { bgColor: false, textColor: false };

  const button = createButton({
    ...options,
    // Parameters with undefined values are removed, so unsupported parameters are not sent to
    // the Telegram client unless the developer has set them.
    toParams: state => removeUndefined({
      color: state.bgColor || (colorsSet.bgColor ? defaultBgColor() : undefined),
      has_shine_effect: state.hasShineEffect,
      icon_custom_emoji_id: state.iconCustomEmojiId,
      is_active: state.isEnabled,
      is_progress_visible: state.isLoaderVisible,
      is_visible: state.isVisible,
      text: state.text,
      text_color: state.textColor || (colorsSet.textColor ? defaultTextColor() : undefined),
      ...toParams && toParams(state),
    }),
  });
  const { core, replaceState, setter } = button;
  const get = <K extends keyof S>(key: K) => computedPick(core.state, key);
  const features: Record<BottomButtonFeature, () => boolean> = {
    hasShineEffect: () => isParamSupported(options.method, 'has_shine_effect'),
    iconCustomEmojiId: () => isParamSupported(options.method, 'icon_custom_emoji_id'),
  };

  const safeSetParamsFn = (
    params: BottomButtonParams<S>,
  ): Result<BottomButtonParamsError, void> => {
    // Environment and usage errors are thrown before the arguments are validated.
    requireMethod(options.method);
    core.assertMounted();
    const { bgColor, iconCustomEmojiId, text, textColor, ...rest } = params;
    const current = core.state.get();
    const next: BottomButtonState = { ...current, ...removeUndefined(rest) };

    for (const [key, value] of [['bgColor', bgColor], ['textColor', textColor]] as const) {
      if (value === null) {
        colorsSet[key] ||= current[key] !== undefined;
        delete next[key];
      } else if (value !== undefined) {
        const rgb = safeToRGB(value);
        if (!rgb.ok) {
          return rgb;
        }
        colorsSet[key] = true;
        next[key] = rgb.data;
      }
    }
    if (iconCustomEmojiId === null || iconCustomEmojiId === '') {
      delete next.iconCustomEmojiId;
    } else if (iconCustomEmojiId !== undefined) {
      if (!CUSTOM_EMOJI_ID.test(iconCustomEmojiId)) {
        return err(new InvalidArgumentsError(
          `Invalid custom emoji identifier: ${iconCustomEmojiId}`,
        ));
      }
      next.iconCustomEmojiId = iconCustomEmojiId;
    }
    if (text !== undefined) {
      next.text = text.trim();
    }
    if (next.text.length > MAX_TEXT_LENGTH) {
      return err(new InvalidArgumentsError(
        `Text length is ${next.text.length}, but the maximum allowed is ${MAX_TEXT_LENGTH}`,
      ));
    }
    if (!next.text && !next.iconCustomEmojiId) {
      return err(new InvalidArgumentsError('Text is required if the button has no icon'));
    }
    replaceState(next as S);
    return ok(undefined);
  };

  const safeSetParams = withIsSupported(
    safeSetParamsFn,
    () => isMethodSupported(options.method),
    features,
  );
  // The setters below pass a single parameter, so only its error can be returned.
  const set = <E extends BottomButtonParamsError>(params: BottomButtonParams<S>) => {
    return safeSetParamsFn(params) as Result<E, void>;
  };
  const safeSetBgColor: SafeColorSetter = bgColor => set({ bgColor } as BottomButtonParams<S>);
  const safeSetTextColor: SafeColorSetter = textColor => {
    return set({ textColor } as BottomButtonParams<S>);
  };
  const safeSetText = (text: string) => {
    return set<InvalidArgumentsError>({ text } as BottomButtonParams<S>);
  };
  const safeSetIconCustomEmojiId = withIsSupported((iconCustomEmojiId: string | null) => {
    return set<InvalidArgumentsError>({ iconCustomEmojiId } as BottomButtonParams<S>);
  }, features.iconCustomEmojiId);

  const component: BottomButton<S> = {
    ...button.component,
    bgColor: computed(() => core.state.get().bgColor || defaultBgColor(), core.subscribe),
    disable: setter('isEnabled', false),
    disableShineEffect: withIsSupported(setter('hasShineEffect', false), features.hasShineEffect),
    enable: setter('isEnabled', true),
    enableShineEffect: withIsSupported(setter('hasShineEffect', true), features.hasShineEffect),
    hasShineEffect: get('hasShineEffect'),
    hide: setter('isVisible', false),
    hideLoader: setter('isLoaderVisible', false),
    iconCustomEmojiId: get('iconCustomEmojiId'),
    isEnabled: get('isEnabled'),
    isLoaderVisible: get('isLoaderVisible'),
    isVisible: get('isVisible'),
    safeSetBgColor,
    safeSetIconCustomEmojiId,
    safeSetParams,
    safeSetText,
    safeSetTextColor,
    setBgColor: throwing(safeSetBgColor),
    setIconCustomEmojiId: throwingWithIsSupported(safeSetIconCustomEmojiId),
    setParams: throwingWithIsSupported(safeSetParams),
    setText: throwing(safeSetText),
    setTextColor: throwing(safeSetTextColor),
    show: setter('isVisible', true),
    showLoader: setter('isLoaderVisible', true),
    text: get('text'),
    textColor: computed(() => core.state.get().textColor || defaultTextColor(), core.subscribe),
  };
  return { ...button, component };
}
