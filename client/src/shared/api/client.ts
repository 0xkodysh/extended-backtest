/**
 * API Client for X10 Exchange
 * Simple axios client for backtesting endpoints
 */

import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4001";

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 0, // Unlimited timeout - never abort requests
  headers: {
    "Content-Type": "application/json",
  },
  // Browser-specific settings
  withCredentials: false, // Set to true if you need CORS credentials
});

// Enhanced client for very long operations (e.g., optimization)
export const longRunningApiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 0, // Unlimited timeout - never abort requests
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json", // Explicitly request JSON response
    "Cache-Control": "no-cache", // Prevent caching for long operations
  },
  // Browser-specific settings for long operations
  withCredentials: false, // Set to true if you need CORS credentials
  responseType: "json", // Ensure JSON parsing
  // Remove transitional settings that might interfere with JSON parsing
});

// Enhanced error handler for long-running operations
const errorHandler = (error: any) => {
  // Only log critical connection errors, not timeout errors (since we have unlimited timeout)
  if (error.code === "ECONNRESET" || error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
    console.error("Connection Error:", {
      code: error.code,
      message: error.message,
      url: error.config?.url,
    });
  }

  return Promise.reject(error);
};

// Enhanced request interceptor to add connection debugging
const requestHandler = (config: any) => {
  // Add timestamp for debugging long requests
  config.metadata = { startTime: Date.now() };
  return config;
};

// Enhanced response interceptor to log long request times
const responseHandler = (response: any) => {
  const duration = Date.now() - response.config.metadata?.startTime;
  // Only log requests that take longer than 30 seconds for monitoring
  if (duration > 30000) {
    console.info(`Long request completed: ${response.config.url} took ${Math.round(duration / 1000)}s`);
  }
  return response;
};

apiClient.interceptors.request.use(requestHandler);
apiClient.interceptors.response.use(responseHandler, errorHandler);

longRunningApiClient.interceptors.request.use(requestHandler);
longRunningApiClient.interceptors.response.use(responseHandler, errorHandler);
