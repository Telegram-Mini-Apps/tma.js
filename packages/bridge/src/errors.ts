import { errorClass, errorClassWithData } from 'error-kid';

import type { Version } from './types/index.js';

/**
 * Thrown when the current environment provides no known way to communicate with the Telegram
 * client. Usually, it means the app was opened outside Telegram.
 */
export class UnknownEnvError extends /* @__PURE__ */ errorClass({
  message: 'Unable to determine the way to communicate with the Telegram client',
  name: 'UnknownEnvError',
}) {
}

/**
 * Thrown when a method is not supported in the current Mini Apps version.
 */
export class MethodUnsupportedError extends /* @__PURE__ */ errorClassWithData({
  data: (method: string, version: Version) => ({ method, version }),
  message: (method: string, version: Version) => {
    return `Method "${method}" is unsupported in Mini Apps version ${version}`;
  },
  name: 'MethodUnsupportedError',
}) {
}

/**
 * Thrown when a method parameter is not supported in the current Mini Apps version.
 */
export class MethodParameterUnsupportedError extends /* @__PURE__ */ errorClassWithData({
  data: (method: string, param: string, version: Version) => ({ method, param, version }),
  message: (method: string, param: string, version: Version) => {
    return `Parameter "${param}" of "${method}" method is unsupported in Mini Apps version ${version}`;
  },
  name: 'MethodParameterUnsupportedError',
}) {
}

/**
 * Thrown when launch parameters can't be found in any known source.
 */
export class LaunchParamsRetrieveError extends /* @__PURE__ */ errorClassWithData({
  data: (errors: { error: unknown; source: string }[]) => ({ errors }),
  message: (errors: { error: unknown; source: string }[]) => [
    'Unable to retrieve launch parameters from any known source. Perhaps, you have opened your app outside Telegram?',
    '',
    'Collected errors:',
    ...errors.map(({ error, source }) => {
      return `- ${source}: ${error instanceof Error ? error.message : String(error)}`;
    }),
  ].join('\n'),
  name: 'LaunchParamsRetrieveError',
}) {
}

/**
 * Thrown when a value doesn't represent valid launch parameters. The message doesn't include the
 * value, as it contains init data, which is a credential, and messages usually end up in logs.
 * The value is available in `data.value`, the reason is in `cause`.
 */
export class InvalidLaunchParamsError extends /* @__PURE__ */ errorClassWithData({
  cause: (_value: string, cause?: unknown) => cause,
  data: (value: string) => ({ value }),
  message: (_value: string, cause?: unknown) => {
    return `Invalid launch parameters${cause instanceof Error ? `: ${cause.message}` : ''}`;
  },
  name: 'InvalidLaunchParamsError',
}) {
}

/**
 * Thrown when a custom method invocation completed with an error.
 */
export class InvokeCustomMethodFailedError extends /* @__PURE__ */ errorClassWithData({
  data: (error: string) => ({ error }),
  message: (error: string) => `Custom method invocation failed: ${error}`,
  name: 'InvokeCustomMethodFailedError',
}) {
}

/**
 * Thrown when an operation didn't complete in time.
 */
export class TimeoutError extends /* @__PURE__ */ errorClassWithData({
  data: (timeout: number) => ({ timeout }),
  message: (timeout: number) => `Timeout reached: ${timeout}ms`,
  name: 'TimeoutError',
}) {
}

/**
 * Thrown when a value is not a valid base64url string, or it doesn't encode a UTF-8 string.
 */
export class InvalidBase64UrlError extends /* @__PURE__ */ errorClassWithData({
  cause: (_value: string, cause?: unknown) => cause,
  data: (value: string) => ({ value }),
  message: (value: string) => `Invalid base64url string: ${value}`,
  name: 'InvalidBase64UrlError',
}) {
}

/**
 * Thrown when a start parameter can't be decoded or parsed.
 */
export class InvalidStartParamError extends /* @__PURE__ */ errorClassWithData({
  cause: (_value: string, cause?: unknown) => cause,
  data: (value: string) => ({ value }),
  message: (value: string) => `Invalid start parameter: ${value}`,
  name: 'InvalidStartParamError',
}) {
}

/**
 * Thrown when a value is too long to be used as a start parameter.
 */
export class StartParamTooLongError extends /* @__PURE__ */ errorClassWithData({
  data: (length: number) => ({ length }),
  message: (length: number) => {
    return `Encoded start parameter length is ${length}, but the maximum allowed is 512`;
  },
  name: 'StartParamTooLongError',
}) {
}
