import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getReservationRequests,
  getFeeRefunds,
  type RefundFilters,
  getReservationSuspension,
  type ReservationFilters,
} from "@/apis/timeSaleMenus/reservation-requests";

export function useReservationRequests(
  filters: ReservationFilters,
  searchRevision: number,
) {
  return useInfiniteQuery({
    queryKey: ["time-sale-reservation-requests", filters, searchRevision],
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) =>
      getReservationRequests(filters, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor,
    gcTime: 0,
    retry: false,
  });
}

export function useReservationSuspension(designerUserId: number) {
  return useQuery({
    queryKey: ["time-sale-reservation-suspension", designerUserId],
    queryFn: ({ signal }) => getReservationSuspension(designerUserId, signal),
    select: (response) => response.data,
    gcTime: 0,
    retry: false,
  });
}

export function useFeeRefunds(filters: RefundFilters) {
  return useInfiniteQuery({
    queryKey: ["time-sale-fee-refunds", filters],
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) =>
      getFeeRefunds(filters, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor,
    gcTime: 0,
    retry: false,
  });
}
