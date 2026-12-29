"use client";

import { reservationFeeMetrics } from "@/utils/timeSaleMenus";
import { formatNumber } from "./statistics";
import { useState } from "react";
import type { TimeSaleSummary } from "@/apis/dashboards/types";
import type {
  ReservationRequest,
  ReservationStatus,
  SuspensionType,
  SuspensionCause,
} from "@/apis/timeSaleMenus/reservation-requests";
import {
  useReservationRequests,
  useReservationSuspension,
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

const colors = {
  purple: "bg-[#f7f0ff] border-[#8a6aff59] text-[#8a6aff]",
  red: "bg-[#fff1f6] border-[#f21a4559] text-[#f21a45]",
  blue: "bg-[#ebf3ff] border-[#0079ff59] text-[#0079ff]",
};

function Tag({
  tone,
  children,
}: {
  tone: keyof typeof colors;
  children: string;
}) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs leading-[18px] font-semibold ${colors[tone]}`}
    >
      {children}
    </span>
  );
}

export function SuspensionTag({ type }: { type?: SuspensionType | null }) {
  switch (type) {
    case "CONSECUTIVE_TIMEOUT":
      return <Tag tone="red">18시간 만료 연속 정지</Tag>;
    case "CUMULATIVE_FAILURE":
    case "CONSECUTIVE_FAILURE":
      return <Tag tone="purple">거절 누적 정지</Tag>;
    default:
      return <>—</>;
  }
}

function Status({ row }: { row: SuspensionCause | ReservationRequest }) {
  if (row.status === "EXPIRED") {
    if (row.expireReason === "TIMEOUT")
      return <Tag tone="red">18시간 만료</Tag>;
    if (row.expireReason === "RESERVATION_TIME")
      return <Tag tone="purple">시술시간 만료</Tag>;
  }
  if (row.status === "CANCELED") {
    if (row.canceledByUserRole === "DESIGNER")
      return <Tag tone="purple">디자이너 취소</Tag>;
    if (row.canceledByUserRole === "CUSTOMER") {
      // 정지 원인 응답에는 수락 시각이 없다. 명시적인 null만 수락 전으로 본다.
      const acceptedAt = "acceptedAt" in row ? row.acceptedAt : undefined;
      if (acceptedAt === null) return <Tag tone="blue">수락 전 고객 취소</Tag>;
      if (acceptedAt && Number.isFinite(Date.parse(acceptedAt)))
        return <Tag tone="blue">수락 후 고객 취소</Tag>;
      return <Tag tone="blue">고객 취소</Tag>;
    }
  }
  if (row.status === "REJECTED") return <Tag tone="purple">거절</Tag>;
  return <>{labels[row.status]}</>;
}

const cancelReasons = {
  NO_SHOW: "노쇼",
  LATE: "지각",
  OTHER: "기타",
  CHAT_CLOSED: "채팅 종료에 따른 취소",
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
        <HistoryContent designer={designer} name={name} />
      </DialogContent>
    </Dialog>
  );
}

function HistoryContent({
  designer,
  name,
}: {
  designer: Designer;
  name: string;
}) {
  const suspension = useReservationSuspension(designer.userId);
  const current = suspension.isError ? undefined : suspension.data;
  const causes = current?.suspensionType ? current.suspensionCauseList : [];
  const [status, setStatus] = useState<ReservationStatus | "">("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [range, setRange] = useState({ start: "", end: "" });
  const [searchRevision, setSearchRevision] = useState(0);
  const query = useReservationRequests(
    {
      designerUserId: designer.userId,
      status: status || undefined,
      createdAtStartKST: range.start || undefined,
      createdAtEndKST: range.end || undefined,
    },
    searchRevision,
  );
  const rows = query.data?.pages.flatMap((page) => page.dataList) ?? [];
  return (
    <>
      <DialogHeader>
        <DialogTitle>{name} · 리뷰특가 예약 요청 내역</DialogTitle>
        <DialogDescription>
          회원 #{designer.userId} · {designer.companyName ?? "—"}
          {current?.suspensionExpiresAt && (
            <> · 정지 종료 {formatKstTime(current.suspensionExpiresAt)} (KST)</>
          )}
        </DialogDescription>
      </DialogHeader>
      {suspension.isError && (
        <div role="alert">
          정지 원인 확인 불가{" "}
          <Button
            variant="outline"
            disabled={suspension.isFetching}
            onClick={() => suspension.refetch()}
          >
            다시 시도
          </Button>
        </div>
      )}
      {current?.suspensionType && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-4 py-3 text-rose-800">
          <SuspensionTag type={current.suspensionType} />
          <strong>
            {causes.length
              ? `현재 정지 원인 ${causes.length}건`
              : "정지 원인 확인 불가"}
          </strong>
          {causes.map((row) => (
            <span
              key={row.id}
              className="inline-flex items-center gap-2 rounded bg-white px-2 py-1 font-medium"
            >
              #{row.id}
              <Status row={row} />
            </span>
          ))}
        </div>
      )}
      <form
        className="flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(event) => {
          event.preventDefault();
          setSearchRevision((value) => value + 1);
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
            setSearchRevision((value) => value + 1);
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
              ].map((title) => (
                <th
                  key={title}
                  className={
                    title === "상태" ? "w-[201px] pl-5! text-left!" : undefined
                  }
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const cause = causes.some((item) => item.id === row.id);
              const reason =
                row.status === "REJECTED"
                  ? row.rejectReason
                  : row.status === "CANCELED" && row.cancelReason
                    ? cancelReasons[row.cancelReason]
                    : null;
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
                  <td className="pl-5! text-left!">
                    <Status row={row} />
                    {reason && (
                      <div className="mt-1 max-w-44 whitespace-normal break-all text-xs">
                        {reason}
                      </div>
                    )}
                  </td>
                  {reservationFeeMetrics.map(({ amount }) => (
                    <td key={amount}>
                      {formatNumber(row.reservationFee?.[amount], "몽")}
                    </td>
                  ))}
                  <td>{formatKstTime(processedAt(row))}</td>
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
