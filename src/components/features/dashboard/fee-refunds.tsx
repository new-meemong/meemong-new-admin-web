"use client";

import type {
  FeeRefund,
  RefundFilters,
} from "@/apis/timeSaleMenus/reservation-requests";
import {
  useFeeRefunds,
  useRefundChat,
} from "@/queries/timeSaleMenus/reservation-requests";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatKstTime } from "./reservation-history";

function member(id: number | null, name: string | null) {
  if (!id) return name || "—";
  return (
    <a
      className="text-blue-600 hover:underline"
      href={`/user?userId=${id}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {name} #{id}
    </a>
  );
}

function RefundChat({ row }: { row: FeeRefund }) {
  const chat = useRefundChat(row);
  if (chat.isLoading) return <>조회 중…</>;
  if (chat.isError)
    return (
      <button
        type="button"
        className="cursor-pointer text-blue-600 hover:underline"
        disabled={chat.isFetching}
        onClick={() => chat.refetch()}
      >
        다시 조회
      </button>
    );
  if (!chat.data) return <>—</>;
  return (
    <a
      className="text-blue-600 hover:underline"
      href={`https://meemong-chat-admin.vercel.app/latest-review-special-chat-list/${encodeURIComponent(chat.data)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      채팅방 보기
    </a>
  );
}

function RefundList({ filters }: { filters: RefundFilters }) {
  const query = useFeeRefunds(filters);
  const rows = query.data?.pages.flatMap((page) => page.dataList) ?? [];
  const byDate = "refundedAtStartKST" in filters;
  return (
    <>
      <DialogHeader>
        <DialogTitle>리뷰특가 수수료 반환 내역</DialogTitle>
        <DialogDescription>
          {byDate
            ? `반환일 (KST) · ${filters.refundedAtStartKST} ~ ${filters.refundedAtEndKST}`
            : `메뉴 #${filters.timeSaleMenuId} · 수락일 (KST) · ${filters.acceptedAtStartKST ?? "처음"} ~ ${filters.acceptedAtEndKST ?? "현재"}`}
        </DialogDescription>
      </DialogHeader>
      {query.isPending && <p role="status">불러오는 중…</p>}
      {query.isSuccess && !rows.length && <p>반환 내역이 없습니다.</p>}
      {!!rows.length && (
        <div className="overflow-auto max-h-[60vh]">
          <table className="w-full text-left text-sm whitespace-nowrap [&_td]:p-3 [&_th]:p-3">
            <thead className="sticky top-0 bg-gray-50">
              <tr>
                <th>{byDate ? "반환" : "취소"} 일시 (KST)</th>
                <th>메뉴</th>
                <th>반환받은 회원</th>
                <th>취소한 회원</th>
                <th>채팅방</th>
                <th className="text-right">반환량</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b">
                  <td>
                    {formatKstTime(byDate ? row.refundedAt : row.canceledAt)}
                  </td>
                  <td className="max-w-60 whitespace-normal break-words">
                    {row.timeSaleMenuName || "—"}
                  </td>
                  <td>
                    {member(row.refundedUserId, row.refundedUserDisplayName)}
                  </td>
                  <td>
                    {member(
                      row.canceledByUserId,
                      row.canceledByUserDisplayName,
                    )}
                  </td>
                  <td>
                    <RefundChat row={row} />
                  </td>
                  <td className="text-right">
                    {row.reservationFee.refundedMongAmount.toLocaleString(
                      "ko-KR",
                    )}
                    몽
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.isError && <p role="alert">반환 내역을 불러오지 못했습니다.</p>}
      {(query.isError || query.hasNextPage) && (
        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() =>
            query.isError && !query.isFetchNextPageError
              ? query.refetch()
              : query.fetchNextPage()
          }
        >
          {query.isError ? "다시 시도" : "더보기"}
        </Button>
      )}
    </>
  );
}

export function FeeRefunds({
  filters,
  children,
}: {
  filters: RefundFilters;
  children: string;
}) {
  const label =
    "timeSaleMenuId" in filters
      ? `메뉴 #${filters.timeSaleMenuId}`
      : filters.refundedAtStartKST === filters.refundedAtEndKST
        ? filters.refundedAtStartKST
        : `${filters.refundedAtStartKST} ~ ${filters.refundedAtEndKST}`;
  return (
    <span onClick={(event) => event.stopPropagation()}>
      <Dialog>
        <DialogTrigger asChild>
          <button
            type="button"
            className="cursor-pointer text-blue-600 underline underline-offset-4"
            aria-label={`${label} 수수료 반환량 ${children} 내역 보기`}
          >
            {children}
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto grid-cols-1">
          <RefundList filters={filters} />
        </DialogContent>
      </Dialog>
    </span>
  );
}
