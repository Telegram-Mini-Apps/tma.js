import { InvalidBase64UrlError, InvalidStartParamError, StartParamTooLongError } from './errors.js';
import { err, ok, type Result, throwing, unwrap } from './result.js';

const MAX_LENGTH = 512;

/**
 * Encodes a string to base64url.
 * @param value - value to encode.
 * @see https://datatracker.ietf.org/doc/html/rfc4648#section-5
 */
export function encodeBase64Url(value: string): string {
  let binary = '';
  new TextEncoder().encode(value)
    .forEach(byte => {
      binary += String.fromCharCode(byte);
    });
  return btoa(binary).replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Decodes a base64url string.
 * @param value - value to decode.
 * @returns Decoded string, or `InvalidBase64UrlError` if the value is not a valid base64url
 * string, or it doesn't encode a UTF-8 string.
 */
export function safeDecodeBase64Url(value: string): Result<InvalidBase64UrlError, string> {
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    return ok(new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(binary, char => char.charCodeAt(0)),
    ));
  } catch (e) {
    // atob and TextDecoder throw only if the value is invalid.
    return err(new InvalidBase64UrlError(value, e));
  }
}

/**
 * Decodes a base64url string.
 *
 * Throwing version of `safeDecodeBase64Url`.
 * @param value - value to decode.
 * @throws {InvalidBase64UrlError} The value is not a valid base64url string, or it doesn't
 * encode a UTF-8 string.
 */
export const decodeBase64Url = /* @__PURE__ */ throwing(safeDecodeBase64Url);

/**
 * Creates a start parameter from the value. Non-string values are converted to JSON, so
 * `'1'` and `1` produce the same start parameter.
 * @param value - value to encode.
 * @returns Start parameter, or `StartParamTooLongError` if the encoded value exceeds 512
 * characters.
 * @throws {TypeError} The value can't be converted to JSON, e.g. it is `undefined` or a function.
 * @see https://docs.telegram-mini-apps.com/platform/start-parameter
 */
export function safeCreateStartParam(value: unknown): Result<StartParamTooLongError, string> {
  const json = typeof value === 'string' ? value : JSON.stringify(value) as string | undefined;
  if (json === undefined) {
    throw new TypeError(`Unable to convert the value to JSON: ${String(value)}`);
  }
  const encoded = encodeBase64Url(json);
  return encoded.length > MAX_LENGTH
    ? err(new StartParamTooLongError(encoded.length))
    : ok(encoded);
}

/**
 * Creates a start parameter from the value. Non-string values are converted to JSON, so
 * `'1'` and `1` produce the same start parameter.
 *
 * Throwing version of `safeCreateStartParam`.
 * @param value - value to encode.
 * @throws {StartParamTooLongError} The encoded value exceeds 512 characters.
 * @throws {TypeError} The value can't be converted to JSON, e.g. it is `undefined` or a function.
 * @see https://docs.telegram-mini-apps.com/platform/start-parameter
 */
export const createStartParam = /* @__PURE__ */ throwing(safeCreateStartParam);

/**
 * Decodes a start parameter created with `createStartParam`.
 * @param value - start parameter.
 * @param parse - `json` to parse the decoded value as JSON, or a custom parser.
 * @returns Decoded value, or `InvalidStartParamError` if the value is not a valid base64url
 * string, or the parser threw an error. The original error is available in `cause`.
 */
export function safeDecodeStartParam(value: string): Result<InvalidStartParamError, string>;
export function safeDecodeStartParam(
  value: string,
  parse: 'json',
): Result<InvalidStartParamError, unknown>;
export function safeDecodeStartParam<T>(
  value: string,
  parse: (value: string) => T,
): Result<InvalidStartParamError, T>;
export function safeDecodeStartParam(
  value: string,
  parse?: 'json' | ((value: string) => unknown),
): Result<InvalidStartParamError, unknown> {
  const decoded = safeDecodeBase64Url(value);
  if (!decoded.ok) {
    return err(new InvalidStartParamError(value, decoded.error));
  }
  if (!parse) {
    return decoded;
  }
  try {
    return ok(parse === 'json' ? JSON.parse(decoded.data) : parse(decoded.data));
  } catch (e) {
    return err(new InvalidStartParamError(value, e));
  }
}

/**
 * Decodes a start parameter created with `createStartParam`.
 *
 * Throwing version of `safeDecodeStartParam`.
 * @param value - start parameter.
 * @param parse - `json` to parse the decoded value as JSON, or a custom parser.
 * @throws {InvalidStartParamError} The value is not a valid base64url string, or the parser
 * threw an error. The original error is available in `cause`.
 */
export function decodeStartParam(value: string): string;
export function decodeStartParam(value: string, parse: 'json'): unknown;
export function decodeStartParam<T>(value: string, parse: (value: string) => T): T;
export function decodeStartParam(
  value: string,
  parse?: 'json' | ((value: string) => unknown),
): unknown {
  // The overloads can't be passed to throwing() without losing them.
  return unwrap(safeDecodeStartParam(value, parse as (value: string) => unknown));
}
