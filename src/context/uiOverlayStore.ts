import { createContext, useContext, useEffect } from "react";

export interface UIOverlayContextValue {
  openModalCount: number;
  hasOpenModal: boolean;
  incrementOverlay: () => void;
  decrementOverlay: () => void;
}

export const UIOverlayContext = createContext<UIOverlayContextValue | null>(
  null
);

export function useUIOverlay(): UIOverlayContextValue {
  const ctx = useContext(UIOverlayContext);
  if (!ctx) {
    return {
      openModalCount: 0,
      hasOpenModal: false,
      incrementOverlay: () => undefined,
      decrementOverlay: () => undefined,
    };
  }
  return ctx;
}

export function useRegisterModalOverlay(isOpen: boolean): void {
  const ctx = useContext(UIOverlayContext);
  const incrementOverlay = ctx?.incrementOverlay;
  const decrementOverlay = ctx?.decrementOverlay;

  useEffect(() => {
    if (!isOpen || !incrementOverlay || !decrementOverlay) return;
    incrementOverlay();
    return () => {
      decrementOverlay();
    };
  }, [isOpen, incrementOverlay, decrementOverlay]);
}
