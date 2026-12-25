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

export type ReservationRequest = {
  reservationFee?: ReservationFee;
  id: number;
  customerUserDisplayName: string | null;
  timeSaleMenuName: string | null;
  status: ReservationStatus;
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
