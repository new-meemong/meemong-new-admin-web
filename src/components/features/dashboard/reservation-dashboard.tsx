"use client";
import type {
  DashboardDateRange,
  ReservationDay,
  ReservationStatistics,
} from "@/apis/dashboards/types";
import {
  useDashboardReservations,
  useDashboardReservationSummary,
} from "@/queries/dashboards";
import { ascending, formatNumber } from "./statistics";
import { Metric, Panel, QueryState, TrendChart } from "./dashboard-widgets";

export function ReservationMetrics({
  stats,
  requestDetail = "최초 예약요청일 기준",
}: {
  stats: ReservationStatistics;
  requestDetail?: string;
}) {
  return (
    <div className="dashboard-metrics four">
      <Metric
        label="예약 요청"
        value={formatNumber(stats.reservationRequestCount, "건")}
        detail={requestDetail}
      />
      <Metric
        label="수락 대기"
        value={formatNumber(stats.reservationWaitingCount, "건")}
      />
      <Metric
        label="예약 수락"
        value={formatNumber(stats.reservationAcceptCount, "건")}
        detail={`시술 시작 시각 경과 ${formatNumber(stats.reservationAcceptedPastCount, "건")}`}
        color="#34b878"
      />
      <Metric
        label="전체 취소"
        value={formatNumber(stats.reservationCancelCount, "건")}
        detail={`자동취소 ${formatNumber(stats.reservationAutoCancelCount, "건")} · 직접취소 ${formatNumber(stats.reservationDirectCancelCount, "건")}`}
        color="#dc2626"
      />
    </div>
  );
}

const reviewGroups = [
  {
    basis: "예약요청일",
    total: "reviewCount",
    designer: "designerReviewCount",
    model: "modelReviewCount",
  },
  {
    basis: "후기작성일",
    total: "reviewCountByReviewDate",
    designer: "designerReviewCountByReviewDate",
    model: "modelReviewCountByReviewDate",
  },
] as const;

export default function ReservationDashboard({
  range,
}: {
  range: DashboardDateRange;
}) {
  const daily = useDashboardReservations(range);
  const summary = useDashboardReservationSummary(range);
  const stats = summary.data?.data;
  const days = ascending(daily.data?.dataList ?? []);
  return (
    <div className="dashboard-sections">
      <div className="dashboard-section-title">
        <h2>채팅 예약</h2>
        <span>최초 예약요청일 기준 · 수락 후 취소는 취소에만 포함</span>
      </div>
      <QueryState query={summary}>
        {stats && <ReservationMetrics stats={stats} />}
      </QueryState>
      <QueryState query={daily}>
        <Panel
          title="예약 상태 추이"
          description="과거 요청도 현재 상태로 집계하며, 취소 유형이 없는 예약은 전체 취소에만 포함합니다."
        >
          <TrendChart
            unit="건"
            data={days}
            lines={[
              {
                key: "reservationRequestCount",
                label: "예약 요청",
                color: "#007aff",
              },
              {
                key: "reservationWaitingCount",
                label: "대기",
                color: "#86868b",
              },
              {
                key: "reservationAcceptCount",
                label: "수락",
                color: "#34b878",
              },
              {
                key: "reservationCancelCount",
                label: "전체 취소",
                color: "#dc2626",
              },
              {
                key: "reservationAutoCancelCount",
                label: "자동취소",
                color: "#d97706",
              },
              {
                key: "reservationDirectCancelCount",
                label: "직접취소",
                color: "#8b5cf6",
              },
            ]}
          />
        </Panel>
      </QueryState>
      <ServiceReviewStats
        stats={summary.isSuccess ? stats : undefined}
        days={daily.isSuccess ? days : undefined}
      />
    </div>
  );
}

export function ServiceReviewStats({
  stats,
  days,
}: {
  stats?: ReservationStatistics;
  days?: ReservationDay[];
}) {
  if (!stats && !days) return null;
  return (
    <>
      <div className="dashboard-section-title">
        <h2>시술 후기</h2>
        <span>같은 후기를 두 날짜 기준으로 나누어 표시합니다.</span>
      </div>
      <div className="dashboard-grid">
        {reviewGroups.map(({ basis, total, designer, model }) => (
          <Panel
            key={basis}
            title={`${basis} 기준`}
            description={
              basis === "예약요청일"
                ? "해당 기간에 요청한 예약에 쌓인 후기"
                : "해당 기간에 새로 작성된 후기"
            }
          >
            {stats && (
              <div className="dashboard-metrics three">
                <Metric label="전체" value={formatNumber(stats[total], "건")} />
                <Metric
                  label="디자이너"
                  value={formatNumber(stats[designer], "건")}
                />
                <Metric label="고객" value={formatNumber(stats[model], "건")} />
              </div>
            )}
            {days && (
              <TrendChart
                unit="건"
                data={days}
                lines={[
                  { key: total, label: "전체", color: "#007aff" },
                  { key: designer, label: "디자이너", color: "#8b5cf6" },
                  { key: model, label: "고객", color: "#34b878" },
                ]}
              />
            )}
          </Panel>
        ))}
      </div>
    </>
  );
}
