export type ErrorKind = "validation" | "not-found" | "config" | "external";

/** Error esperado de la aplicación: su mensaje está escrito para mostrarse al usuario. */
export class AppError extends Error {
  constructor(readonly kind: ErrorKind, message: string) {
    super(message);
    this.name = "AppError";
  }
}

export const validationError = (message: string) => new AppError("validation", message);

/** Mensaje de cualquier valor lanzado con `throw`. */
export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
