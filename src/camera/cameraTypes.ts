export type CameraFacingMode = 'user' | 'environment'

export type CameraErrorCode =
  | 'permission-denied'
  | 'not-found'
  | 'not-readable'
  | 'unsupported'
  | 'unknown'

export class CameraError extends Error {
  constructor(
    public readonly code: CameraErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'CameraError'
  }
}
