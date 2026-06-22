import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import useShopStore from "@/stores/shopStore";

const fetchShops = async () => {
  const response = await fetch("/api/shopify/shops");

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch shops: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.data || [];
};

export const useShops = () => {
  const { data: session, status } = useSession();
  const { allShops, setAllShops, isShopsCacheStale, getShops, _hasHydrated } =
    useShopStore();

  const [immediateShops, setImmediateShops] = useState([]);
  const [isLoadingFromCache, setIsLoadingFromCache] = useState(true);

  // Provide immediate access to cached shops
  useEffect(() => {
    if (_hasHydrated) {
      const cachedShops = getShops();
      setImmediateShops(cachedShops);
      setIsLoadingFromCache(false);
    }
  }, [_hasHydrated, getShops]);

  const query = useQuery({
    queryKey: ["shops"],
    queryFn: fetchShops,
    enabled: !!session?.user && _hasHydrated, // Only fetch when user is authenticated and store is hydrated
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    // Only refetch if cache is stale or no shops exist
    refetchInterval: (data, query) => {
      if (!_hasHydrated) return false;
      return isShopsCacheStale() ? 0 : false; // Refetch immediately if stale
    },
  });

  // Update store when fresh data arrives
  useEffect(() => {
    if (query.data && query.data.length > 0) {
      setAllShops(query.data);
      setImmediateShops(query.data);
    }
  }, [query.data, setAllShops]);

  // Return cached shops immediately, with fresh data as fallback
  const shops = immediateShops.length > 0 ? immediateShops : query.data || [];
  const isLoading =
    !_hasHydrated ||
    (isLoadingFromCache && immediateShops.length === 0) ||
    query.isLoading;
  const error = query.error;

  return {
    data: shops,
    isLoading,
    error,
    refetch: query.refetch,
    isStale: isShopsCacheStale(),
    hasCachedData: immediateShops.length > 0,
  };
};

// Utility hook for shop connection updates
export const useShopConnection = () => {
  const queryClient = useQueryClient();
  const { addShop, updateShop, removeShop } = useShopStore();

  const updateShopsAfterConnection = () => {
    // Invalidate and refetch shops data
    queryClient.invalidateQueries({ queryKey: ["shops"] });
  };

  const addNewShop = (shop) => {
    addShop(shop);
  };

  const updateExistingShop = (shopId, updates) => {
    updateShop(shopId, updates);
  };

  const removeExistingShop = (shopId) => {
    removeShop(shopId);
  };

  return {
    updateShopsAfterConnection,
    addNewShop,
    updateExistingShop,
    removeExistingShop,
  };
};
