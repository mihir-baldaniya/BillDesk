// Imports
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";

function SmoothScroll() {
  const { pathname } = useLocation();

  // Smooth Scroll Instance
  const lenisRef = useRef(null);

  // Initialize Global Smooth Scrolling
  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    function initializeScroll() {
      lenisRef.current?.destroy();
      lenisRef.current = null;

      if (motionPreference.matches) return;

      lenisRef.current = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.05,
        wheelMultiplier: 1,
        infinite: false,
        anchors: true,
        allowNestedScroll: true,

        // Preserve Native Scrolling Inside Modals and Dropdowns
        prevent: (node) =>
          Boolean(
            node.closest?.(
              ".modal, .offcanvas, .dropdown-menu, textarea",
            ),
          ),
      });
    }

    initializeScroll();

    motionPreference.addEventListener("change", initializeScroll);

    return () => {
      lenisRef.current?.destroy();
      lenisRef.current = null;

      motionPreference.removeEventListener(
        "change",
        initializeScroll,
      );
    };
  }, []);

  // Reset Scroll Position After Page Navigation
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, {
        immediate: true,
        force: true,
      });
    } else {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
    }
  }, [pathname]);

  return null;
}

export default SmoothScroll;