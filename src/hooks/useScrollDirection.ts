import { useEffect, useRef, useState } from "react";

// Always shown this close to the top, and only hidden past the second threshold
const ALWAYS_SHOWN_BELOW_PX = 50;
const HIDDEN_PAST_PX = 150;

/**
 * Whether a header that gets out of the way should be shown: hidden while scrolling down,
 * shown again when scrolling up or near the top.
 */
export function useScrollDirection(): boolean {
  const [showHeader, setShowHeader] = useState(true);
  // A ref: the listener reads it without being re-attached at each scroll event
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY < ALWAYS_SHOWN_BELOW_PX || currentScrollY < lastScrollY.current) {
        setShowHeader(true);
      } else if (currentScrollY > lastScrollY.current && currentScrollY > HIDDEN_PAST_PX) {
        setShowHeader(false);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return showHeader;
}
