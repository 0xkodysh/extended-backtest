/**
 * Theme constants and color utilities
 */

export const colors = {
  // Performance colors
  performance: {
    positive: "text-green-500 dark:text-green-400",
    negative: "text-red-500 dark:text-red-400", 
    neutral: "text-yellow-500 dark:text-yellow-400"
  },
  
  // Status colors
  status: {
    success: "text-green-600",
    error: "text-red-600",
    warning: "text-orange-500",
    info: "text-blue-600"
  },
  
  // UI element colors
  ui: {
    primary: "text-blue-600",
    secondary: "text-purple-600", 
    muted: "text-muted-foreground"
  }
} as const;

export const backgrounds = {
  performance: {
    positive: "bg-green-50 dark:bg-green-900/20",
    negative: "bg-red-50 dark:bg-red-900/20",
    neutral: "bg-yellow-50 dark:bg-yellow-900/20"
  },
  
  status: {
    success: "bg-green-100 dark:bg-green-900/30",
    error: "bg-red-100 dark:bg-red-900/30",
    warning: "bg-orange-100 dark:bg-orange-900/30",
    info: "bg-blue-100 dark:bg-blue-900/30"
  }
} as const;

export const borders = {
  performance: {
    positive: "border-green-200 dark:border-green-800",
    negative: "border-red-200 dark:border-red-800",
    neutral: "border-yellow-200 dark:border-yellow-800"
  },
  
  status: {
    success: "border-green-300 dark:border-green-700",
    error: "border-red-300 dark:border-red-700", 
    warning: "border-orange-300 dark:border-orange-700",
    info: "border-blue-300 dark:border-blue-700"
  }
} as const;

/**
 * Get performance color class based on value
 */
export function getPerformanceColor(value: number): string {
  if (value > 0) return colors.performance.positive;
  if (value < 0) return colors.performance.negative;
  return colors.performance.neutral;
}

/**
 * Get status color class
 */
export function getStatusColor(status: 'success' | 'error' | 'warning' | 'info'): string {
  return colors.status[status];
}

/**
 * Common grid layouts to avoid duplication
 */
export const layouts = {
  grid: {
    responsive2: "grid grid-cols-1 md:grid-cols-2 gap-4",
    responsive3: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", 
    responsive4: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
    cards: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
  },
  
  container: {
    default: "container mx-auto p-6 space-y-6",
    centered: "container mx-auto max-w-4xl p-6 space-y-6",
    full: "container mx-auto max-w-full p-6 space-y-6"
  }
} as const;