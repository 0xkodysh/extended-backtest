// Error types
export const ErrorType = {
  VALIDATION: "validation",
  STORAGE: "storage",
  NETWORK: "network",
  UNKNOWN: "unknown",
} as const;

export type ErrorType = (typeof ErrorType)[keyof typeof ErrorType];

// Interface for structured error
export interface AppError {
  type: ErrorType;
  message: string;
  details?: any;
  timestamp: number;
  context?: string;
}

// Creating structured error
export function createAppError(
  type: ErrorType,
  message: string,
  details?: any,
  context?: string
): AppError {
  return { type, message, details, timestamp: Date.now(), context };
}

// Error logger
export class ErrorLogger {
  private static instance: ErrorLogger;
  private errors: AppError[] = [];
  private maxErrors = 100;

  static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  log(error: AppError): void {
    this.errors.unshift(error);
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }
    if (import.meta.env.DEV) {
      console.error(`[${error.type.toUpperCase()}] ${error.message}`, {
        details: error.details,
        context: error.context,
        timestamp: new Date(error.timestamp).toISOString(),
      });
    }
  }

  getErrors(): AppError[] {
    return [...this.errors];
  }

  getErrorsByType(type: ErrorType): AppError[] {
    return this.errors.filter((error) => error.type === type);
  }

  clearErrors(): void {
    this.errors = [];
  }
}

// Global error handler
export function handleError(
  error: Error | AppError | unknown,
  context?: string
): AppError {
  const logger = ErrorLogger.getInstance();
  let appError: AppError;
  if (error instanceof Error) {
    appError = createAppError(
      ErrorType.UNKNOWN,
      error.message,
      { stack: error.stack, name: error.name },
      context
    );
  } else if (typeof error === "object" && error !== null && "type" in error) {
    appError = error as AppError;
  } else {
    appError = createAppError(ErrorType.UNKNOWN, String(error), error, context);
  }
  logger.log(appError);
  return appError;
}

// Specialized error handlers
export function handleValidationError(
  message: string,
  details?: any,
  context?: string
): AppError {
  return handleError(
    createAppError(ErrorType.VALIDATION, message, details, context),
    context
  );
}

export function handleStorageError(
  message: string,
  details?: any,
  context?: string
): AppError {
  return handleError(
    createAppError(ErrorType.STORAGE, message, details, context),
    context
  );
}

export function handleNetworkError(
  message: string,
  details?: any,
  context?: string
): AppError {
  return handleError(
    createAppError(ErrorType.NETWORK, message, details, context),
    context
  );
}

// Utilities for working with errors
export function isAppError(error: any): error is AppError {
  return (
    error &&
    typeof error === "object" &&
    "type" in error &&
    "message" in error &&
    "timestamp" in error
  );
}

export function formatErrorForUser(error: AppError): string {
  switch (error.type) {
    case ErrorType.VALIDATION:
      return `Validation error: ${error.message}`;
    case ErrorType.STORAGE:
      return `Data storage error: ${error.message}`;
    case ErrorType.NETWORK:
      return `Network error: ${error.message}`;
    default:
      return `An error occurred: ${error.message}`;
  }
}

// React Error Boundary helper
export function createErrorBoundaryHandler() {
  return (error: Error, errorInfo: { componentStack: string }) => {
    handleError(error, `React Error Boundary: ${errorInfo.componentStack}`);
  };
}
