"use client";

import { motion } from "framer-motion";

type Props = {
  children: React.ReactNode;
  className?: string;
  fadeOnly?: boolean;
};

export default function PageTransition({ children, className = "", fadeOnly = false }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: fadeOnly ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
