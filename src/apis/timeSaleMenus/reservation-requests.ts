import type { ReservationFee } from "@/models/timeSaleMenus";
import { fetcher } from "@/apis/core";

export type ReservationStatus =
  | "WAITING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELED"
  | "EXPIRED";

export type ReservationFilters = {
  designerUserId: number;
  status?: ReservationStatus;
  createdAtStartKST?: string;
  createdAtEndKST?: string;
};

export type SuspensionType =
  | "CUMULATIVE_FAILURE"
  | "CONSECUTIVE_TIMEOUT"
  | "CONSECUTIVE_FAILURE";

export type SuspensionCause = {
  id: number;
  status: ReservationStatus;
  canceledByUserRole?: "DESIGNER" | "CUSTOMER" | null;
  expireReason?: "TIMEOUT" | "RESERVATION_TIME" | null;
};

export function getReservationSuspension(
  designerUserId: number,
  signal?: AbortSignal,
) {
  return fetcher<{
    data: {
      suspensionType: SuspensionType | null;
      suspensionExpiresAt: string | null;
      suspensionCauseList: SuspensionCause[];
    };
  }>("/api/v1/admins/time-sale-menu-reservation-requests/suspension", {
    query: { designerUserId },
    signal,
  });
}

export type ReservationRequest = SuspensionCause & {
  cancelReason?: "NO_SHOW" | "LATE" | "OTHER" | "CHAT_CLOSED" | null;
  reservationFee?: ReservationFee;
  customerUserDisplayName: string | null;
  timeSaleMenuName: string | null;
  createdAt: string;
  reservationStartAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  canceledAt: string | null;
  expiredAt: string | null;
  rejectReason: string | null;
};

export function getReservationRequests(
  {
    designerUserId,
    status,
    createdAtStartKST,
    createdAtEndKST,
  }: ReservationFilters,
  cursor?: number,
  signal?: AbortSignal,
) {
  return fetcher<{ dataList: ReservationRequest[]; nextCursor: number | null }>(
    "/api/v1/admins/time-sale-menu-reservation-requests",
    {
      query: {
        designerUserId,
        status,
        createdAtStartKST,
        createdAtEndKST,
        cursor,
      },
      signal,
    },
  );
}

export type RefundFilters =
  | { refundedAtStartKST: string; refundedAtEndKST: string }
  | {
      designerUserId: number;
      timeSaleMenuId: number;
      acceptedAtStartKST?: string;
      acceptedAtEndKST?: string;
    };

// 원장에는 연결된 예약이 삭제된 거래도 남는다.
export type FeeRefund = {
  id: number | null;
  timeSaleMenuId: number | null;
  designerUserId: number;
  customerUserId: number | null;
  timeSaleMenuName: string | null;
  refundedAt?: string;
  canceledAt: string | null;
  refundedUserId: number | null;
  refundedUserDisplayName: string | null;
  canceledByUserId: number | null;
  canceledByUserDisplayName: string | null;
  reservationFee: ReservationFee;
};

export function getFeeRefunds(
  filters: RefundFilters,
  cursor?: number,
  signal?: AbortSignal,
) {
  return fetcher<{ dataList: FeeRefund[]; nextCursor: number | null }>(
    "/api/v1/admins/time-sale-menu-reservation-requests",
    {
      query:
        "timeSaleMenuId" in filters
          ? {
              designerUserId: filters.designerUserId,
              timeSaleMenuId: filters.timeSaleMenuId,
              isFeeRefunded: true,
              acceptedAtStartKST: filters.acceptedAtStartKST,
              acceptedAtEndKST: filters.acceptedAtEndKST,
              cursor,
            }
          : {
              refundedAtStartKST: filters.refundedAtStartKST,
              refundedAtEndKST: filters.refundedAtEndKST,
              cursor,
            },
      signal,
    },
  );
}
