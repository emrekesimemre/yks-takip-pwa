"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiChevronDown, FiX } from "react-icons/fi";
import { useAndroidBack } from "./useAndroidBack";
import { useMobile } from "./useMobile";

type Props = {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className: string;
};

export default function FieldSelect(props: Props) {
  const { label, value, options, onChange, className } = props;
  const mobile = useMobile();

  if (!mobile) {
    return (
      <select
        aria-label={label}
        value={value}
        className={className}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  return <MobileFieldSelect {...props} />;
}

function MobileFieldSelect({ label, value, options, onChange, className }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useAndroidBack(open, () => dialog.current?.close(), 100);
  const selected = options.find((option) => option.value === value) ?? options[0];

  function showOptions() {
    const panel = dialog.current;
    if (!panel) return;
    panel.showModal();
    setOpen(true);
    const current = panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <button
        type="button"
        className={
          className +
          " inline-flex min-h-12 min-w-0 max-w-full items-center justify-between gap-2 text-left text-base! focus-visible:outline-blue-500"
        }
        aria-label={label + ", " + (selected?.label ?? "")}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={!options.length}
        onClick={showOptions}
      >
        <span className="truncate">{selected?.label}</span>
        <FiChevronDown className="shrink-0 text-slate-500" aria-hidden="true" />
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          aria-labelledby={titleId}
          className="field-options fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 w-full max-w-lg rounded-t-3xl bg-white text-slate-900 shadow-xl backdrop:bg-slate-900/40"
          onClose={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <div className="flex max-h-[80dvh] flex-col pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 py-2 pl-5 pr-3">
              <h2 id={titleId} className="text-base font-semibold">
                {label}
              </h2>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full text-xl"
                aria-label="Kapat"
                onClick={() => dialog.current?.close()}
              >
                <FiX />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain p-2">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected?.value === option.value}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-base wrap-anywhere active:bg-slate-100 aria-pressed:bg-blue-50 aria-pressed:font-semibold aria-pressed:text-blue-700"
                  onClick={() => {
                    dialog.current?.close();
                    if (option.value !== value) onChange(option.value);
                  }}
                >
                  {option.label}
                  {selected?.value === option.value && (
                    <FiCheck className="shrink-0 text-xl" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
