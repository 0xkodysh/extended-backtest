import { useScrollToTop } from "@/shared/hooks/useScrollToTop";

/**
 * Component that automatically scrolls to top when route changes
 * Should be placed inside Router but outside Routes
 */
export function ScrollToTop() {
  useScrollToTop();
  return null;
}
