import { create } from "zustand";
import { persist } from "zustand/middleware";

const useSidebarStore = create(
  persist(
    (set) => ({
      isCollapsed: false,
      setIsCollapsed: (isCollapsed) => set({ isCollapsed }),
      toggleCollapsed: () =>
        set((state) => ({ isCollapsed: !state.isCollapsed })),
    }),
    {
      name: "sidebar-storage", // unique name for localStorage key
    }
  )
);

export default useSidebarStore;
