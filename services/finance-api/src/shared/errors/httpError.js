export class HttpError extends Error {
  constructor(status, message, code = "request_error") {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }

  static badRequest(message) { return new HttpError(400, message, "bad_request"); }
  static unauthorized(message = "Authentication required") { return new HttpError(401, message, "unauthorized"); }
  static forbidden(message = "Access denied") { return new HttpError(403, message, "forbidden"); }
  static notFound(message = "Route not found") { return new HttpError(404, message, "not_found"); }
  static unprocessable(message) { return new HttpError(422, message, "validation_error"); }
  static conflict(message) { return new HttpError(409, message, "conflict"); }
  static tooLarge(message) { return new HttpError(413, message, "payload_too_large"); }
}
