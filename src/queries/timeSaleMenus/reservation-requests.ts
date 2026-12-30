import { resolveFirestoreDatabaseId } from "@/lib/firebase/database";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getReservationRequests,
  getFeeRefunds,
  type RefundFilters,
  type FeeRefund,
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

export function useRefundChat({
  id,
  timeSaleMenuId,
  designerUserId,
  customerUserId,
}: FeeRefund) {
  // 연결 대상 채팅 어드민은 운영 DB만 사용한다.
  const enabled =
    process.env.NEXT_PUBLIC_API_URL &&
    resolveFirestoreDatabaseId() === "meemong-chat" &&
    designerUserId !== customerUserId &&
    [id, timeSaleMenuId, designerUserId, customerUserId].every(
      (value) => value != null && Number.isSafeInteger(value) && value > 0,
    );
  return useQuery({
    queryKey: [
      "refund-chat",
      id,
      timeSaleMenuId,
      designerUserId,
      customerUserId,
    ],
    enabled: Boolean(enabled),
    queryFn: async () => {
      if (!id || !timeSaleMenuId || !customerUserId) return null;
      const { findRefundChat } = await import("@/apis/firestore/refundChat");
      return findRefundChat(id, timeSaleMenuId, designerUserId, customerUserId);
    },
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}
