import { describe, expect, it } from 'vitest';

import { InvalidBase64UrlError, InvalidStartParamError, StartParamTooLongError } from './errors.js';
import {
  createStartParam,
  decodeBase64Url,
  decodeStartParam,
  encodeBase64Url,
  safeCreateStartParam,
  safeDecodeBase64Url,
  safeDecodeStartParam,
} from './start-param.js';
import { catchError } from '../test/catchError.js';

describe('base64url', () => {
  it('should encode and decode unicode strings', () => {
    const value = 'Привет, 世界! ✓ <>?';
    const encoded = encodeBase64Url(value);
    expect(encoded).toMatch(/^[\w-]*$/);
    expect(decodeBase64Url(encoded)).toBe(value);
    expect(safeDecodeBase64Url(encoded)).toEqual({ data: value, ok: true });
  });

  it.each([
    ['not base64url', '%%%'],
    ['not UTF-8', '_w'],
  ])('should throw InvalidBase64UrlError if the value is %s', (_, value) => {
    const error = catchError(() => decodeBase64Url(value));
    expect(error).toSatisfy(e => InvalidBase64UrlError.is(e));
    expect((error as InvalidBase64UrlError).data).toEqual({ value });
    expect((error as InvalidBase64UrlError).cause).toBeInstanceOf(Error);
  });

  it('should return InvalidBase64UrlError from safeDecodeBase64Url', () => {
    const result = safeDecodeBase64Url('%%%');
    expect(!result.ok && InvalidBase64UrlError.is(result.error)).toBe(true);
  });
});

describe('createStartParam / decodeStartParam', () => {
  it('should encode strings and JSON values', () => {
    expect(decodeStartParam(createStartParam('hello'))).toBe('hello');
    expect(decodeStartParam(createStartParam({ a: [1] }), 'json')).toEqual({ a: [1] });
    expect(decodeStartParam(createStartParam('42'), Number)).toBe(42);
  });

  it('should throw StartParamTooLongError', () => {
    expect(createStartParam('a'.repeat(384))).toHaveLength(512);
    expect(catchError(() => createStartParam('a'.repeat(385))))
      .toSatisfy(e => StartParamTooLongError.is(e));
  });

  it('should return StartParamTooLongError from safeCreateStartParam', () => {
    expect(safeCreateStartParam('42')).toEqual({ data: createStartParam('42'), ok: true });
    expect(safeCreateStartParam('a'.repeat(400)))
      .toEqual({ error: new StartParamTooLongError(534), ok: false });
  });

  it.each([undefined, () => 1, Symbol('a')])('should throw TypeError if the value is %s', value => {
    expect(() => createStartParam(value)).toThrow(TypeError);
    expect(() => safeCreateStartParam(value)).toThrow(TypeError);
  });

  it.each([
    ['not base64url', '%%%', undefined, InvalidBase64UrlError],
    ['not JSON', encodeBase64Url('{'), 'json' as const, SyntaxError],
    ['rejected by the parser', encodeBase64Url('a'), () => {
      throw new RangeError('oops');
    }, RangeError],
  ])('should throw InvalidStartParamError if the value is %s', (_, value, parse, cause) => {
    const error = catchError(() => decodeStartParam(value, parse as 'json'));
    expect(error).toSatisfy(e => InvalidStartParamError.is(e));
    expect((error as InvalidStartParamError).data).toEqual({ value });
    expect((error as InvalidStartParamError).cause).toBeInstanceOf(cause);
  });

  it('should return InvalidStartParamError from safeDecodeStartParam', () => {
    expect(safeDecodeStartParam(createStartParam('a'))).toEqual({ data: 'a', ok: true });
    const result = safeDecodeStartParam('%%%', 'json');
    expect(!result.ok && InvalidStartParamError.is(result.error)).toBe(true);
  });
});
