"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import ConfirmModal from "@/components/ConfirmModal";

type Request = {
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve: (accepted: boolean) => void;
};

const ConfirmContext = createContext<((request: Request) => () => void) | null>(
  null,
);

export function useConfirm() {
  const open = useContext(ConfirmContext);
  const cancel = useRef<(() => void) | undefined>(undefined);
  // A pending action must not run after leaving its form or student.
  useEffect(() => () => cancel.current?.(), []);
  return (message: string, confirmLabel = "Onayla", danger = false) =>
    new Promise<boolean>((resolve) => {
      if (!open) return resolve(false);
      cancel.current?.();
      cancel.current = open({ message, confirmLabel, danger, resolve });
    });
}

export default function ConfirmProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [request, setRequest] = useState<Request | null>(null);
  const current = useRef<Request | null>(null);
  const finish = useCallback((item: Request, accepted: boolean) => {
    if (current.current !== item) return;
    current.current = null;
    setRequest(null);
    item.resolve(accepted);
  }, []);
  const open = useCallback(
    (item: Request) => {
      if (current.current) {
        item.resolve(false);
        return () => {};
      }
      current.current = item;
      setRequest(item);
      return () => finish(item, false);
    },
    [finish],
  );

  return (
    <ConfirmContext.Provider value={open}>
      {children}
      <ConfirmModal
        isOpen={!!request}
        title="İşlemi onayla"
        message={request?.message ?? ""}
        confirmLabel={request?.confirmLabel}
        variant={request?.danger ? "danger" : "default"}
        onCancel={() => request && finish(request, false)}
        onConfirm={() => request && finish(request, true)}
      />
    </ConfirmContext.Provider>
  );
}
