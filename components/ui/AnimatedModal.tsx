"use client";

import { useAndroidBack } from "@/components/ui/useAndroidBack";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef } from "react";

type Props = {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  className?: string;
  zIndex?: number;
  mobilePage?: boolean;
};

export default function AnimatedModal({
  isOpen,
  onClose,
  children,
  className = "",
  zIndex = 50,
  mobilePage = false,
}: Props) {
  useAndroidBack(isOpen, onClose, zIndex);
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isOpen || !mobilePage || !viewport) return;
    function resize() {
      if (!backdrop.current || !viewport) return;
      backdrop.current.style.setProperty("--visible-height", viewport.height + "px");
      backdrop.current.style.setProperty("--visible-top", viewport.offsetTop + "px");
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [isOpen, mobilePage]);
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`fixed inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm cursor-pointer ${mobilePage ? "mobile-modal-backdrop md:p-4" : "p-4"}`}
          style={{ zIndex }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", damping: 28, stiffness: 350 }}
            className={className + (mobilePage ? " mobile-modal-page" : "")}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
