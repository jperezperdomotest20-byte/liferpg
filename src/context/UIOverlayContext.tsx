import { useCallback, useState, type ReactNode } from "react";
import { UIOverlayContext } from "./uiOverlayStore";

export function UIOverlayProvider({ children }: { children: ReactNode }) {
  const [openModalCount, setOpenModalCount] = useState(0);

  const incrementOverlay = useCallback(() => {
    setOpenModalCount((count) => count + 1);
  }, []);

  const decrementOverlay = useCallback(() => {
    setOpenModalCount((count) => Math.max(0, count - 1));
  }, []);

  return (
    <UIOverlayContext.Provider
      value={{
        openModalCount,
        hasOpenModal: openModalCount > 0,
        incrementOverlay,
        decrementOverlay,
      }}
    >
      {children}
    </UIOverlayContext.Provider>
  );
}
