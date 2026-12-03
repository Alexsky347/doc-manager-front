import { useEffect, useState } from "react";

// Below this width the page uses its phone layout
const MOBILE_MAX_WIDTH = 1024;

/**
 * Whether the window is narrow enough for the phone layout; follows resizing.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < MOBILE_MAX_WIDTH);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobile;
}
