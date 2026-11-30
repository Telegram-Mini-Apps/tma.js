export { matchError } from 'error-kid';

export { hasWebviewProxy, isIframe, isTMA, isTMAAsync } from './env.js';
export {
  InvalidBase64UrlError,
  InvalidLaunchParamsError,
  InvalidStartParamError,
  InvokeCustomMethodFailedError,
  LaunchParamsRetrieveError,
  MethodParameterUnsupportedError,
  MethodUnsupportedError,
  StartParamTooLongError,
  TimeoutError,
  UnknownEnvError,
} from './errors.js';
export {
  emitEvent,
  offAll,
  offAnyEvent,
  offEvent,
  onAnyEvent,
  onEvent,
  type EmitEventArgs,
  type OnEventOptions,
} from './events.js';
export {
  invokeCustomMethod,
  safeInvokeCustomMethod,
  type InvokeCustomMethodOptions,
} from './invokeCustomMethod.js';
export {
  parseLaunchParams,
  retrieveLaunchParams,
  retrieveRawInitData,
  retrieveRawLaunchParams,
  safeParseLaunchParams,
  safeRetrieveLaunchParams,
  safeRetrieveRawInitData,
  safeRetrieveRawLaunchParams,
  serializeLaunchParams,
  type LaunchParams,
} from './launch-params.js';
export { getLogger, isDebug, setDebug, setLogger, type Logger } from './logger.js';
export {
  mockTelegramEnv,
  type MockedMethodCall,
  type MockTelegramEnvOptions,
} from './mockTelegramEnv.js';
export { getTargetOrigin, postEvent, setTargetOrigin, type PostEventFn } from './post-event.js';
export {
  captureSameRequest,
  createRequestId,
  request,
  safeRequest,
  type RequestFnArgs,
  type RequestFnOptions,
  type RequestOptions,
  type RequestResult,
} from './request.js';
export {
  createStartParam,
  decodeBase64Url,
  decodeStartParam,
  encodeBase64Url,
  safeCreateStartParam,
  safeDecodeBase64Url,
  safeDecodeStartParam,
} from './start-param.js';
export { err, ok, type Result, throwing, unwrap } from './result.js';
export {
  compareVersions,
  createPostEvent,
  type CreatePostEventOptions,
  getReleaseVersion,
  supports,
  type MethodNameWithVersionedParams,
  type MethodVersionedParam,
  type OnUnsupportedFn,
} from './versions.js';
export type * from './types/index.js';
