"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { AdminHotel, AdminHotelListQuery, HotelContentInput } from "@booking/shared";
import { adminDashboardKeys } from "@/features/dashboard/hooks";
import { adminStaffKeys } from "@/features/staff/hooks";
import { createHotel, deleteHotel, fetchAdminHotel, fetchAdminHotels, saveHotel, setHotelStatus } from "./api";

export const adminHotelKeys = {
  all: ["admin-hotels"] as const,
  lists: () => [...adminHotelKeys.all, "list"] as const,
  list: (query: AdminHotelListQuery) => [...adminHotelKeys.lists(), query] as const,
  detail: (id: string) => [...adminHotelKeys.all, "detail", id] as const,
};

export function useAdminHotels(query: AdminHotelListQuery) {
  return useQuery({
    queryKey: adminHotelKeys.list(query),
    queryFn: () => fetchAdminHotels(query),
    placeholderData: keepPreviousData,
  });
}

export function useAdminHotel(id: string) {
  return useQuery({ queryKey: adminHotelKeys.detail(id), queryFn: () => fetchAdminHotel(id) });
}

/** Every write returns the full detail: put it in the cache and refresh the lists. */
function storeHotel(queryClient: QueryClient, hotel: AdminHotel) {
  queryClient.setQueryData(adminHotelKeys.detail(hotel.id), hotel);
  return queryClient.invalidateQueries({ queryKey: adminHotelKeys.lists() });
}

export function useCreateHotel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createHotel,
    onSuccess: (hotel) => storeHotel(queryClient, hotel),
  });
}

export function useSaveHotel(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: HotelContentInput) => saveHotel(id, input),
    onSuccess: (hotel) => storeHotel(queryClient, hotel),
  });
}

/**
 * Refreshes the hotel lists (list page, hotel filters), staff (their hotel links go) and the dashboard (hotel
 * count). The detail is left alone: the page that showed it is left.
 */
export function useDeleteHotel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteHotel(id),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminHotelKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: adminStaffKeys.all }),
        queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all }),
      ]),
  });
}

export function useSetHotelStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isActive: boolean) => setHotelStatus(id, isActive),
    onSuccess: (hotel) => storeHotel(queryClient, hotel),
  });
}
