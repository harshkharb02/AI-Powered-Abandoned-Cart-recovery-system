import { create } from "zustand";
import { persist } from "zustand/middleware";

const useShopStore = create(
  persist(
    (set, get) => ({
      // State
      selectedShop: null,
      allShops: [],
      shopsLastFetched: null,
      _hasHydrated: false,

      // Actions
      setSelectedShop: (shop) => set({ selectedShop: shop }),
      setAllShops: (shops) =>
        set({
          allShops: shops,
          shopsLastFetched: Date.now(),
        }),
      addShop: (shop) =>
        set((state) => ({
          allShops: [...state.allShops, shop],
        })),
      updateShop: (shopId, updates) =>
        set((state) => ({
          allShops: state.allShops.map((shop) =>
            shop._id === shopId ? { ...shop, ...updates } : shop
          ),
        })),
      removeShop: (shopId) =>
        set((state) => ({
          allShops: state.allShops.filter((shop) => shop._id !== shopId),
        })),
      setHasHydrated: (state) => set({ _hasHydrated: state }),

      // Utility actions
      clearShops: () => set({ selectedShop: null, allShops: [] }),

      // Check if shops cache is stale (older than 5 minutes)
      isShopsCacheStale: () => {
        const { shopsLastFetched } = get();
        if (!shopsLastFetched) return true;
        return Date.now() - shopsLastFetched > 5 * 60 * 1000; // 5 minutes
      },

      // Get shops with fallback to empty array
      getShops: () => {
        const { allShops } = get();
        return allShops || [];
      },
    }),
    {
      name: "shop-store", // unique name for localStorage key
      // Persist both selectedShop and allShops data
      partialize: (state) => ({
        selectedShop: state.selectedShop,
        allShops: state.allShops,
        shopsLastFetched: state.shopsLastFetched,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export default useShopStore;
