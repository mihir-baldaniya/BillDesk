// Imports
import { motion, useReducedMotion } from "motion/react";

function PageTransition({ children }) {
  // Check the user's reduced motion preference
  const reduceMotion = useReducedMotion();

  // Frontend UI with Page Transition
  return (
    <>
      <motion.div
        initial={{
          opacity: reduceMotion ? 1 : 0,
          y: reduceMotion ? 0 : 12,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.7,
          ease: "easeOut",
        }}
      >
        {children}
      </motion.div>
    </>
  );
}

export default PageTransition;