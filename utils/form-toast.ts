import type { FormEvent } from "react";
import { toast } from "sonner";

// Keep native constraint checks, but show only the first invalid field per submit.
export function showFormError(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const field = event.target;
  if (
    !(
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    )
  )
    return;
  if (event.currentTarget.querySelector(":invalid") !== field) return;
  field.focus();
  const { valueMissing, typeMismatch, rangeUnderflow, rangeOverflow } =
    field.validity;
  const message = valueMissing
    ? "Bu alanı doldurun."
    : typeMismatch && field.type === "email"
      ? "Geçerli bir e-posta adresi girin."
      : rangeUnderflow || rangeOverflow
        ? "Değer izin verilen aralığın dışında."
        : "Bu alana geçerli bir değer girin.";
  toast.error(message, { id: "form-validation" });
}
