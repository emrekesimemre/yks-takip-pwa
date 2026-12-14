"use client";

import { useEffect, useRef } from "react";
import { FiAlertTriangle, FiInfo } from "react-icons/fi";
import AnimatedModal from "@/components/ui/AnimatedModal";

type Props = {
  isOpen: boolean;
  title: string;
  message: string;
  confirmation?: {
    expected: string;
    value: string;
    onChange: (value: string) => void;
  };
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmation,
  confirmLabel = "Onayla",
  cancelLabel = "İptal",
  variant = "default",
  isLoading = false,
  onConfirm,
  onCancel,
}: Props) {
  const isDanger = variant === "danger";
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    const dialog = content.current;
    const cancel = dialog?.querySelector("button");
    (dialog?.querySelector("input") ?? cancel)?.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key !== "Escape" && event.key !== "Tab") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") {
        cancel?.click();
        return;
      }
      const controls = dialog?.querySelectorAll<HTMLElement>("input:enabled, button:enabled");
      if (!controls?.length) return;
      const index = Array.from(controls).findIndex((el) => el === document.activeElement);
      const step = event.shiftKey ? -1 : 1;
      controls[(index + step + controls.length) % controls.length].focus();
    }
    document.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("keydown", handleKey, true);
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return (
    <AnimatedModal
      isOpen={isOpen}
      onClose={!isLoading ? onCancel : undefined}
      zIndex={60}
      className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
    >
      <div
        className={`h-1 ${isDanger ? "bg-gradient-to-r from-red-500 to-rose-500" : "bg-gradient-to-r from-blue-500 to-indigo-500"}`}
      />
      <div ref={content} className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isDanger ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"
            }`}
          >
            {isDanger ? (
              <FiAlertTriangle className="text-xl" />
            ) : (
              <FiInfo className="text-xl" />
            )}
          </div>
          <div>
            <h2
              id="confirm-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              {title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mt-1">
              {message}
            </p>
          </div>
        </div>

        {confirmation && (
          <label className="block mb-5 text-sm text-slate-700 break-words">
            Onaylamak için <strong>{confirmation.expected}</strong> yazın.
            <input
              type="text"
              className="input-premium mt-2"
              autoComplete="off"
              spellCheck={false}
              disabled={isLoading}
              value={confirmation.value}
              onChange={(event) => confirmation.onChange(event.target.value)}
            />
          </label>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="btn-secondary disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading || (!!confirmation && confirmation.value.trim() !== confirmation.expected)}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-50 ${
              isDanger
                ? "bg-red-600 hover:bg-red-700 shadow-sm shadow-red-500/20"
                : "btn-primary"
            }`}
          >
            {isLoading ? "İşleniyor..." : confirmLabel}
          </button>
        </div>
      </div>
    </AnimatedModal>
  );
}
