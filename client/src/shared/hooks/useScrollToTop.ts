import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Programmatically scroll to top of the page
 */
export function scrollToTop() {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
}

/**
 * Hook that scrolls to top of the page when route changes
 */
export function useScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    scrollToTop();
  }, [location.pathname]);
}
