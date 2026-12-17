import { useInfiniteQuery } from "@tanstack/react-query";
import {
  getReservationRequests,
  type ReservationFilters,
} from "@/apis/timeSaleMenus/reservation-requests";

export function useReservationRequests(filters: ReservationFilters) {
  return useInfiniteQuery({
    queryKey: ["time-sale-reservation-requests", filters],
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) =>
      getReservationRequests(filters, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor,
    gcTime: 0,
    retry: false,
  });
}
