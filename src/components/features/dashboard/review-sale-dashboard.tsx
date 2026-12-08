"use client";
import type { DashboardDateRange, TimeSaleDay } from "@/apis/dashboards/types";
import {
  useDashboardTimeSales,
  useDashboardTimeSaleSummary,
} from "@/queries/dashboards";
import { ascending, formatNumber, groupValues, reasonRows } from "./statistics";
import {
  Funnel,
  FUNNEL_COLORS,
  Metric,
  Panel,
  QueryState,
  Ranking,
  TrendChart,
} from "./dashboard-widgets";

export const saleSummary = (days: TimeSaleDay[]) =>
  days.reduce(
    (sum, day) => ({
      views: sum.views + day.totals.totalViewCount,
      clicks: sum.clicks + day.totals.totalLinkClickCount,
      reserved:
        sum.reserved +
        day.model.reservedCount +
        day.model.reservedOtherTimeCount,
      requests: sum.requests + day.designer.totalReservationCount,
      accepted: sum.accepted + day.designer.acceptCount,
      rejected: sum.rejected + day.designer.rejectCount,
    }),
    { views: 0, clicks: 0, reserved: 0, requests: 0, accepted: 0, rejected: 0 },
  );
export const customerFunnel = (summary: ReturnType<typeof saleSummary>) => [
  { label: "노출", value: summary.views, color: FUNNEL_COLORS.blue },
  { label: "링크 클릭", value: summary.clicks, color: FUNNEL_COLORS.sky },
  { label: "예약 완료", value: summary.reserved, color: FUNNEL_COLORS.orange },
];
export default function ReviewSaleDashboard({
  range,
}: {
  range: DashboardDateRange;
}) {
  const query = useDashboardTimeSales(range);
  const summaryQuery = useDashboardTimeSaleSummary(range);
  const missed = summaryQuery.data?.data.missedRequestChat;
  const payerRate = missed?.missedRequestDesignerCount
    ? (
        (missed.payingDesignerCount / missed.missedRequestDesignerCount) *
        100
      ).toFixed(1) + "%"
    : "—";
  const days = ascending(query.data?.dataList ?? []);
  const latest = days.at(-1);
  const summary = saleSummary(days);
  return (
    <div className="dashboard-sections">
      <QueryState query={query}>
        <div className="dashboard-metrics three">
          <Metric
            label="활성 디자이너"
            value={formatNumber(latest?.totals.activeDesignerCount, "명")}
            detail="현재 활성 메뉴 · 예약 시간 칩 기준"
          />
          <Metric
            label="활성 메뉴"
            value={formatNumber(latest?.totals.totalActiveMenuCount, "개")}
            detail="종료일까지 생성 · 현재 활성 상태"
            color="#34b878"
          />
          <Metric
            label="노출"
            value={formatNumber(summary.views, "회")}
            detail="선택 기간 합계"
          />
        </div>
        <div className="dashboard-grid">
          <Panel
            title="고객 반응 퍼널"
            description={`노출 대비 예약 전환율 ${summary.views ? ((summary.reserved / summary.views) * 100).toFixed(1) + "%" : "—"}`}
          >
            <Funnel rows={customerFunnel(summary)} />
          </Panel>
          <Panel
            title="디자이너 반응 퍼널"
            description={`예약 응답 대비 수락률 ${summary.requests ? ((summary.accepted / summary.requests) * 100).toFixed(1) + "%" : "—"}`}
          >
            <Funnel
              rows={[
                {
                  label: "예약 응답",
                  value: summary.requests,
                  color: FUNNEL_COLORS.blue,
                },
                {
                  label: "수락",
                  value: summary.accepted,
                  color: FUNNEL_COLORS.green,
                },
                {
                  label: "거절",
                  value: summary.rejected,
                  color: FUNNEL_COLORS.orange,
                },
              ]}
              rateBasis="first"
            />
          </Panel>
        </div>
        <Panel
          title="성과 추이"
          description="노출(좌축) · 링크 클릭 · 예약 완료 · 예약 수락 · 예약 거절 · 무응답(우축)"
        >
          <TrendChart
            data={days.map((day) => ({
              dateKST: day.dateKST,
              views: day.totals.totalViewCount,
              clicks: day.totals.totalLinkClickCount,
              accepted: day.designer.acceptCount,
              rejected: day.designer.rejectCount,
              noResponse: day.designer.noResponseCount,
              reserved:
                day.model.reservedCount + day.model.reservedOtherTimeCount,
            }))}
            lines={[
              { key: "views", label: "노출", color: "#86868b" },
              {
                key: "clicks",
                label: "링크 클릭",
                color: "#007aff",
                right: true,
              },
              {
                key: "reserved",
                label: "예약 완료",
                color: "#34b878",
                right: true,
              },
              {
                key: "accepted",
                label: "예약 수락",
                color: "#8b5cf6",
                right: true,
              },
              {
                key: "rejected",
                label: "예약 거절",
                color: "#dc2626",
                right: true,
              },
              {
                key: "noResponse",
                label: "무응답",
                color: "#d97706",
                right: true,
              },
            ]}
          />
        </Panel>
      </QueryState>
      <section
        className="dashboard-sections missed-request-section"
        aria-label="놓친요청"
      >
        <div className="dashboard-section-title missed-request-heading">
          <h2>놓친요청</h2>
          <span>
            고객이 ‘예약을 진행하지 않았어요’를 고른 요청 · 디자이너 채팅 결제
          </span>
        </div>
        <QueryState query={summaryQuery}>
          {missed && (
            <div className="dashboard-metrics three">
              <Metric
                label="놓친요청 받은 디자이너"
                markerSrc="/dashboard/consultation-created.svg"
                value={formatNumber(missed.missedRequestDesignerCount, "명")}
                detail="놓친요청이 1건 이상 생긴 디자이너"
              />
              <Metric
                label="결제한 디자이너"
                markerSrc="/dashboard/consultation-answers.svg"
                value={formatNumber(missed.payingDesignerCount, "명")}
                detail={`놓친요청 받은 디자이너 대비 ${payerRate}`}
              />
              <Metric
                label="사용 몽"
                markerSrc="/dashboard/consultation-payment.svg"
                value={formatNumber(missed.totalUsedMongAmount, "몽")}
                detail={`놓친요청 채팅 결제 ${formatNumber(missed.paymentCount, "건")}`}
              />
            </div>
          )}
        </QueryState>
        {query.isSuccess && (
          <Panel
            title="일별 결제 건수"
            description="놓친요청 채팅 결제 · 결제일 기준"
          >
            <TrendChart
              data={days.map((day) => ({
                dateKST: day.dateKST,
                paymentCount: day.designer.missedRequestChat?.paymentCount,
              }))}
              lines={[{ key: "paymentCount", label: "결제", color: "#007aff" }]}
              unit="건"
            />
          </Panel>
        )}
      </section>
      {query.isSuccess && (
        <>
          <div className="dashboard-grid">
            <Panel title="고객 거절 사유" description="예약하지 않은 이유">
              <Ranking
                rows={reasonRows(days.map((day) => day.model.rejectCounts))}
              />
            </Panel>
            <Panel
              title="디자이너 거절 사유"
              description="예약 요청을 거절한 이유"
            >
              <Ranking
                rows={reasonRows(days.map((day) => day.designer.rejectCounts))}
                color="#ff453a"
              />
            </Panel>
          </div>
          <Panel
            title="고객 거절 · 직접 입력 사유"
            description="‘기타 직접 입력’으로 남긴 사유"
          >
            <Ranking
              rows={groupValues(
                days.flatMap((day) => day.model.rejectEtcTextList),
                (text) => text,
                () => 1,
              )}
            />
          </Panel>
          <p className="dashboard-note">
            예약 완료는 고객의 예약 완료·다른 시간 예약 완료 응답 합계입니다.
            수락·거절·취소는 서로 다른 발생 시점으로 집계됩니다. 예약 취소{" "}
            {formatNumber(
              days.reduce(
                (sum, day) => sum + day.totals.reservationCancelCount,
                0,
              ),
              "건",
            )}
            . 놓친요청 결제·실제 차감 몽은 결제일 기준입니다.
          </p>
        </>
      )}
    </div>
  );
}
