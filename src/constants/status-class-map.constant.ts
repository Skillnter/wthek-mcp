/**
 * Mapping of common HTTP status codes to their corresponding class names in http-error-kit.
 * The 2.x names follow RFC 9110 (e.g. 413 is `ContentTooLargeError`); see
 * `DEPRECATED_CLASS_NAMES` for the 1.x names.
 * @constant
 *
 * @example
 * ```typescript
 * import { STATUS_CLASS_MAP } from "@wthek/mcp";
 *
 * const notFoundClass = STATUS_CLASS_MAP[404]; // "NotFoundError"
 * ```
 */
export const STATUS_CLASS_MAP: Record<number, string> = {
  400: "BadRequestError",
  401: "UnauthorizedError",
  402: "PaymentRequiredError",
  403: "ForbiddenError",
  404: "NotFoundError",
  405: "MethodNotAllowedError",
  406: "NotAcceptableError",
  407: "ProxyAuthenticationRequiredError",
  408: "RequestTimeoutError",
  409: "ConflictError",
  410: "GoneError",
  411: "LengthRequiredError",
  412: "PreconditionFailedError",
  413: "ContentTooLargeError",
  414: "UriTooLongError",
  415: "UnsupportedMediaTypeError",
  416: "RangeNotSatisfiableError",
  417: "ExpectationFailedError",
  418: "ImATeapotError",
  419: "InsufficientSpaceOnResourceError",
  420: "MethodFailureError",
  421: "MisdirectedRequestError",
  422: "UnprocessableContentError",
  423: "LockedError",
  424: "FailedDependencyError",
  425: "TooEarlyError",
  426: "UpgradeRequiredError",
  428: "PreconditionRequiredError",
  429: "TooManyRequestsError",
  431: "RequestHeaderFieldsTooLargeError",
  451: "UnavailableForLegalReasonsError",
  500: "InternalServerError",
  501: "NotImplementedError",
  502: "BadGatewayError",
  503: "ServiceUnavailableError",
  504: "GatewayTimeoutError",
  505: "HttpVersionNotSupportedError",
  506: "VariantAlsoNegotiatesError",
  507: "InsufficientStorageError",
  508: "LoopDetectedError",
  510: "NotExtendedError",
  511: "NetworkAuthenticationRequiredError",
};

/**
 * http-error-kit 1.x class names, still exported by 2.x as `@deprecated`
 * aliases of the same classes, mapped to their 2.x names. Lookups and the
 * audit accept the old names and answer with the new ones.
 * @constant
 *
 * @example
 * ```typescript
 * import { DEPRECATED_CLASS_NAMES } from "@wthek/mcp";
 *
 * DEPRECATED_CLASS_NAMES.UnprocessableEntityError; // "UnprocessableContentError"
 * ```
 */
export const DEPRECATED_CLASS_NAMES: Record<string, string> = {
  RequestTooLongError: "ContentTooLargeError",
  RequestUriTooLongError: "UriTooLongError",
  RequestedRangeNotSatisfiableError: "RangeNotSatisfiableError",
  UnprocessableEntityError: "UnprocessableContentError",
};
