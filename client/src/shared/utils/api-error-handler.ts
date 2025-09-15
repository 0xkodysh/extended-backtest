/**
 * Utility for safe API error handling
 * Converts various error formats into readable string
 */
export function formatApiError(err: any): string {
  let errorMessage = "An unexpected error occurred";

  if (err.response?.data?.detail) {
    const detail = err.response.data.detail;

    if (Array.isArray(detail)) {
      // If this is validation errors array (FastAPI Pydantic)
      errorMessage = detail
        .map((error) => {
          if (typeof error === "string") return error;
          if (error.msg) return error.msg;
          if (error.message) return error.message;
          return JSON.stringify(error);
        })
        .join(", ");
    } else if (typeof detail === "string") {
      errorMessage = detail;
    } else if (typeof detail === "object" && detail !== null) {
      errorMessage = detail.msg || detail.message || JSON.stringify(detail);
    }
  } else if (err.response?.data?.message) {
    errorMessage = err.response.data.message;
  } else if (err.message) {
    errorMessage = err.message;
  }

  return errorMessage;
}

/**
 * Safe error logging for development
 */
export function logApiError(err: any, context?: string) {
  const prefix = context ? `[${context}]` : "[API Error]";
  console.error(prefix, {
    message: err.message,
    response: err.response?.data,
    status: err.response?.status,
    url: err.config?.url,
  });
}
