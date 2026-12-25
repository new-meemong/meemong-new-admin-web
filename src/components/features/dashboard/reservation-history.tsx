"use client";

import { reservationFeeMetrics } from "@/utils/timeSaleMenus";
import { formatNumber } from "./statistics";
import { useState } from "react";
import type { TimeSaleSummary } from "@/apis/dashboards/types";
import type {
  ReservationRequest,
  ReservationStatus,
} from "@/apis/timeSaleMenus/reservation-requests";
import { useReservationRequests } from "@/queries/timeSaleMenus/reservation-requests";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Designer = NonNullable<
  TimeSaleSummary["data"]["current"]
>["exposureSuspendedDesignerList"][number];

const kst = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatKstTime(value?: string | null) {
  return value ? kst.format(new Date(value)) : "—";
}

const labels: Record<ReservationStatus, string> = {
  WAITING: "승인 대기",
  ACCEPTED: "승인",
  REJECTED: "거절",
  CANCELED: "취소",
  EXPIRED: "만료",
};

function processedAt(row: ReservationRequest) {
  return {
    WAITING: null,
    ACCEPTED: row.acceptedAt,
    REJECTED: row.rejectedAt,
    CANCELED: row.canceledAt,
    EXPIRED: row.expiredAt,
  }[row.status];
}

export function ReservationHistory({ designer }: { designer: Designer }) {
  const name = designer.displayName ?? designer.DisplayName ?? "디자이너";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={name + " #" + designer.userId + " 예약 내역 보기"}
        >
          내역 보기
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-6xl max-h-[90vh] overflow-y-auto grid-cols-1 text-sm">
        <DialogHeader>
          <DialogTitle>{name} · 리뷰특가 예약 요청 내역</DialogTitle>
          <DialogDescription>
            회원 #{designer.userId} · {designer.companyName ?? "—"} · 정지 종료{" "}
            {formatKstTime(
              designer.designerInfoTimeSaleExposureSuspensionExpiresAt,
            )}{" "}
            (KST)
          </DialogDescription>
        </DialogHeader>
        <HistoryContent designer={designer} />
      </DialogContent>
    </Dialog>
  );
}

function HistoryContent({ designer }: { designer: Designer }) {
  const causes = designer.timeSaleMenuReservationRequestIdList ?? [];
  const [status, setStatus] = useState<ReservationStatus | "">("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [range, setRange] = useState({ start: "", end: "" });
  const query = useReservationRequests({
    designerUserId: designer.userId,
    status: status || undefined,
    createdAtStartKST: range.start || undefined,
    createdAtEndKST: range.end || undefined,
  });
  const rows = query.data?.pages.flatMap((page) => page.dataList) ?? [];
  return (
    <>
      {causes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-4 py-3 text-rose-800">
          <strong>현재 정지 원인 {causes.length}건</strong>
          {causes.map((id) => (
            <span key={id} className="rounded bg-white px-2 py-1 font-medium">
              #{id}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-gray-600">현재 정지 원인을 확인할 수 없습니다.</p>
      )}
      <form
        className="flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(event) => {
          event.preventDefault();
          setRange({ start, end });
        }}
      >
        <select
          aria-label="예약 상태"
          className="h-9 rounded-md border px-2"
          value={status}
          onChange={(e) => setStatus(e.target.value as ReservationStatus | "")}
        >
          <option value="">전체 상태</option>
          {Object.entries(labels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <span className="ml-2">요청일 (KST)</span>
        <input
          type="date"
          className="h-9 rounded-md border px-2"
          aria-label="요청 시작일"
          value={start}
          max={end || undefined}
          onChange={(e) => setStart(e.target.value)}
        />
        ~
        <input
          type="date"
          className="h-9 rounded-md border px-2"
          aria-label="요청 종료일"
          value={end}
          min={start || undefined}
          onChange={(e) => setEnd(e.target.value)}
        />
        <Button type="submit">검색</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setStatus("");
            setStart("");
            setEnd("");
            setRange({ start: "", end: "" });
          }}
        >
          초기화
        </Button>
      </form>
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>
              {[
                "요청 ID",
                "요청 일시",
                "고객",
                "메뉴",
                "예약 일시",
                "상태",
                ...reservationFeeMetrics.map(({ label }) => `수수료 ${label}`),
                "처리 일시",
                "거절 사유",
              ].map((title) => (
                <th key={title}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const cause = causes.includes(row.id);
              return (
                <tr key={row.id} className={cause ? "bg-rose-50" : undefined}>
                  <td>
                    #{row.id}{" "}
                    {cause && (
                      <strong className="ml-1 rounded bg-rose-700 px-2 py-1 text-white">
                        정지 원인
                      </strong>
                    )}
                  </td>
                  <td>{formatKstTime(row.createdAt)}</td>
                  <td>{row.customerUserDisplayName ?? "—"}</td>
                  <td>
                    <div className="max-w-44 whitespace-normal break-all">
                      {row.timeSaleMenuName ?? "—"}
                    </div>
                  </td>
                  <td>{formatKstTime(row.reservationStartAt)}</td>
                  <td className="font-semibold">{labels[row.status]}</td>
                  {reservationFeeMetrics.map(({ amount }) => (
                    <td key={amount}>
                      {formatNumber(row.reservationFee?.[amount], "몽")}
                    </td>
                  ))}
                  <td>{formatKstTime(processedAt(row))}</td>
                  <td>
                    <div className="max-w-48 whitespace-normal break-all">
                      {row.rejectReason ?? "—"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {query.isPending && <p role="status">예약 요청을 불러오는 중입니다.</p>}
      {query.isSuccess && !rows.length && (
        <p className="py-6 text-center">예약 요청 내역이 없습니다.</p>
      )}
      {query.isError ? (
        <div role="alert">
          예약 내역을 불러오지 못했습니다.{" "}
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() =>
              query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch()
            }
          >
            다시 시도
          </Button>
        </div>
      ) : (
        query.hasNextPage && (
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => query.fetchNextPage()}
          >
            더 보기
          </Button>
        )
      )}
    </>
  );
}
