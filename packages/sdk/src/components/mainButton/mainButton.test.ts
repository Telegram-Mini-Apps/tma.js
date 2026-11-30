import { emitEvent, MethodParameterUnsupportedError } from '@tma.js/bridge';
import { describe, expect, it, vi } from 'vitest';

import { createMainButton } from './mainButton.js';
import { setup } from '../../../test/utils.js';
import { InvalidArgumentsError, InvalidColorError } from '../../errors.js';
import { createThemeParams } from '../themeParams/themeParams.js';

describe('mainButton', () => {
  it('should send the whole state omitting missing values', () => {
    const calls = setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    button.setParams({ bgColor: undefined, isVisible: true, text: 'Submit' });
    expect(calls).toHaveBeenCalledWith({
      name: 'web_app_setup_main_button',
      params: {
        has_shine_effect: false,
        is_active: true,
        is_progress_visible: false,
        is_visible: true,
        text: 'Submit',
      },
    });
    expect(button.text()).toBe('Submit');
  });

  it.each([
    ['show', 'isVisible', true],
    ['hide', 'isVisible', false],
    ['enable', 'isEnabled', true],
    ['disable', 'isEnabled', false],
    ['showLoader', 'isLoaderVisible', true],
    ['hideLoader', 'isLoaderVisible', false],
    ['enableShineEffect', 'hasShineEffect', true],
    ['disableShineEffect', 'hasShineEffect', false],
  ] as const)('%s should set %s to %s', (method, key, value) => {
    setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    button.setParams({ [key]: !value });
    button[method]();
    expect(button.state()[key]).toBe(value);
  });

  it('should trim the text and normalize colors', () => {
    setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    button.setParams({ bgColor: '#ABC', text: '  Submit  ', textColor: 'rgb(255, 0, 0)' });
    expect(button.state()).toMatchObject({ bgColor: '#aabbcc', text: 'Submit', textColor: '#ff0000' });
  });

  it.each([
    ['the text is too long', { text: 'a'.repeat(65) }],
    ['the text is empty and there is no icon', { text: '   ' }],
    ['the custom emoji identifier is invalid', { iconCustomEmojiId: 'abc' }],
  ])('should return InvalidArgumentsError if %s', (_, params) => {
    const calls = setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    const result = button.safeSetParams(params);
    expect(!result.ok && InvalidArgumentsError.is(result.error)).toBe(true);
    expect(() => button.setParams(params)).toThrow(InvalidArgumentsError);
    expect(calls).not.toHaveBeenCalled();
  });

  it('should allow an empty text if the button has an icon', () => {
    setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    expect(button.safeSetParams({ iconCustomEmojiId: '1234567890', text: '' }).ok).toBe(true);
    const result = button.safeSetIconCustomEmojiId(null);
    expect(!result.ok && InvalidArgumentsError.is(result.error)).toBe(true);
  });

  it('should return InvalidColorError if the color is invalid', () => {
    setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    const result = button.safeSetBgColor('nope');
    expect(!result.ok && InvalidColorError.is(result.error)).toBe(true);
    expect(() => button.setTextColor('nope')).toThrow(InvalidColorError);
  });

  it('should reset a color to the default one, sending it to the Telegram client', () => {
    const calls = setup({ launchParams: { tgWebAppThemeParams: { button_color: '#111111' } } });
    const theme = createThemeParams();
    theme.mount();
    const button = createMainButton(theme);
    button.mount();
    button.setBgColor('#222222');
    calls.mockClear();
    button.setBgColor(null);
    expect(button.state().bgColor).toBeUndefined();
    expect(button.bgColor()).toBe('#111111');
    expect(calls).toHaveBeenCalledExactlyOnceWith({
      name: 'web_app_setup_main_button',
      params: expect.objectContaining({ color: '#111111' }),
    });
  });

  it('should not send a color which was never set', () => {
    const calls = setup();
    const button = createMainButton(createThemeParams());
    button.mount();
    button.setBgColor(null);
    button.show();
    expect(calls.mock.calls[0][0].params).not.toHaveProperty('color');
  });

  it('should throw MethodParameterUnsupportedError for unsupported parameters', () => {
    setup({ version: '9.0' });
    const button = createMainButton(createThemeParams());
    button.mount();
    expect(() => button.setIconCustomEmojiId('1234567890')).toThrow(MethodParameterUnsupportedError);
    expect(button.iconCustomEmojiId()).toBeUndefined();
    expect(() => button.show()).not.toThrow();
  });

  it('should take default colors from the theme', () => {
    setup({ launchParams: { tgWebAppThemeParams: { button_color: '#111111' } } });
    const theme = createThemeParams();
    const button = createMainButton(theme);
    expect(button.bgColor()).toBe('#2481cc');
    expect(button.textColor()).toBe('#ffffff');

    const listener = vi.fn();
    button.bgColor.subscribe(listener);
    theme.mount();
    expect(listener).toHaveBeenCalledExactlyOnceWith('#111111', '#2481cc');
    expect(button.bgColor()).toBe('#111111');

    button.mount();
    button.setBgColor('#222222');
    expect(button.bgColor()).toBe('#222222');
  });

  it('should listen to clicks', () => {
    const listener = vi.fn();
    createMainButton(createThemeParams()).onClick(listener);
    emitEvent('main_button_pressed');
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe('support checks', () => {
  it('should check the button parameters support', () => {
    const button = createMainButton(createThemeParams());
    expect(button.setParams.isSupported()).toBe(false);
    expect(button.setParams.supports('hasShineEffect')).toBe(false);
    setup({ version: '7.9' });
    expect(button.setParams.isSupported()).toBe(true);
    expect(button.setParams.supports('hasShineEffect')).toBe(false);
    expect(button.enableShineEffect.isSupported()).toBe(false);
    expect(button.disableShineEffect.isSupported()).toBe(false);
    setup({ version: '7.10' });
    expect(button.setParams.supports('hasShineEffect')).toBe(true);
    expect(button.enableShineEffect.isSupported()).toBe(true);
    expect(button.setParams.supports('iconCustomEmojiId')).toBe(false);
    expect(button.setIconCustomEmojiId.isSupported()).toBe(false);
    setup({ version: '9.5' });
    expect(button.setParams.supports('iconCustomEmojiId')).toBe(true);
    expect(button.setIconCustomEmojiId.isSupported()).toBe(true);
  });
});
