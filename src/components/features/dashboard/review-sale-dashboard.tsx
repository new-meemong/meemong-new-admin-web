"use client";
import type {
  DashboardDateRange,
  TimeSaleDay,
  TimeSaleSummary,
} from "@/apis/dashboards/types";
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
import { ReservationFeeStats } from "./reservation-fee-stats";
import {
  SuspensionTag,
  ReservationHistory,
  formatKstTime,
} from "./reservation-history";
import {
  ReservationMetrics,
  ServiceReviewStats,
} from "./reservation-dashboard";

export const saleSummary = (days: TimeSaleDay[]) =>
  days.reduce(
    (sum, day) => ({
      menuViewCount: sum.menuViewCount + day.menuViewCount,
      reservationLinkClickCount:
        sum.reservationLinkClickCount + day.reservationLinkClickCount,
      reservationRequestCount:
        sum.reservationRequestCount + day.reservationRequestCount,
    }),
    {
      menuViewCount: 0,
      reservationLinkClickCount: 0,
      reservationRequestCount: 0,
    },
  );
export const customerFunnel = (stats: ReturnType<typeof saleSummary>) => [
  { label: "메뉴 조회", value: stats.menuViewCount, color: FUNNEL_COLORS.blue },
  {
    label: "링크 클릭",
    value: stats.reservationLinkClickCount,
    color: FUNNEL_COLORS.sky,
  },
  {
    label: "예약 요청",
    value: stats.reservationRequestCount,
    color: FUNNEL_COLORS.orange,
  },
];
const reasons = new Map([
  ["DESIGNER_UNDECIDED", "디자이너 미정"],
  ["MENU_UNDECIDED", "메뉴 미정"],
  ["TIME_UNAVAILABLE", "원하는 시간 예약 마감"],
  ["CONSIDERING", "예약 고민 중"],
  ["ETC", "기타 직접 입력"],
  ["TIME_ALREADY_RESERVED", "동일 시간 예약 중복"],
  ["INSUFFICIENT_TREATMENT_TIME", "시술 시간 부족"],
  ["EXTERNAL_EDUCATION", "교육·세미나 일정 중복"],
  ["STORE_UNAVAILABLE", "매장 사유로 운영 불가"],
  ["NAVER_RESERVATION_INFO_MISMATCH", "네이버 예약 정보와 연락처 불일치"],
  ["NAVER_RESERVATION_NOT_FOUND", "네이버 예약 내역 없음"],
]);
const reasonRanking = (counts: Record<string, number>) =>
  reasonRows([counts]).map((row) => ({
    ...row,
    label: reasons.get(row.label) ?? row.label,
  }));
const rate = (value: number, total: number) =>
  total ? ((value / total) * 100).toFixed(1) + "%" : "—";

function SaleOverview({ stats }: { stats: TimeSaleSummary["data"] }) {
  const current = stats.current;
  const types = stats.reservationRequestCounts;
  return (
    <>
      <div className="dashboard-section-title">
        <h2>현재 현황</h2>
        <span>조회 기간과 무관한 현재 기준</span>
      </div>
      <div className="dashboard-metrics three">
        <Metric
          label="활성 디자이너"
          value={formatNumber(
            current?.activeDesignerCount ?? stats.activeDesignerCount,
            "명",
          )}
          detail="예약 슬롯이 연결된 활성 메뉴 보유자"
        />
        <Metric
          label="활성 메뉴"
          value={formatNumber(
            current?.activeMenuCount ?? stats.activeMenuCount,
            "개",
          )}
          color="#34b878"
        />
        <Metric
          label="노출 정지 디자이너"
          value={formatNumber(current?.exposureSuspendedDesignerCount, "명")}
          color="#dc2626"
        />
      </div>
      {!!current?.exposureSuspendedDesignerList.length && (
        <details className="dashboard-panel">
          <summary>노출 정지 디자이너 목록</summary>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>회원 ID</th>
                  <th>디자이너</th>
                  <th>매장</th>
                  <th>정지 상태</th>
                  <th>정지 종료 일시 (KST)</th>
                  <th>예약 요청</th>
                </tr>
              </thead>
              <tbody>
                {current.exposureSuspendedDesignerList.map((user) => (
                  <tr key={user.userId}>
                    <td>{user.userId}</td>
                    <td>{user.displayName ?? user.DisplayName ?? "—"}</td>
                    <td>{user.companyName ?? "—"}</td>
                    <td>
                      <SuspensionTag type={user.suspensionType} />
                    </td>
                    <td>
                      {formatKstTime(
                        user.designerInfoTimeSaleExposureSuspensionExpiresAt,
                      )}
                    </td>
                    <td>
                      <ReservationHistory designer={user} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <div className="dashboard-section-title">
        <h2>리뷰특가 예약</h2>
        <span>예약요청일 기준 현재 상태 · 수락 후 취소는 취소에만 포함</span>
      </div>
      <ReservationMetrics
        stats={stats}
        requestDetail={`네이버 ${formatNumber(types.NAVER_RESERVED, "건")} · 다른 시간 ${formatNumber(types.OTHER_TIME_RESERVED, "건")}`}
      />
      <div className="dashboard-metrics three">
        <Metric
          label="메뉴 조회"
          value={formatNumber(stats.menuViewCount, "회")}
          detail="조회일 기준"
        />
        <Metric
          label="예약 링크 클릭"
          value={formatNumber(stats.reservationLinkClickCount, "회")}
          detail="클릭일 기준"
        />
        <Metric
          label="고객 응답"
          value={formatNumber(
            stats.reservationRequestCount + stats.reservationNotRequestedCount,
            "건",
          )}
          detail={`미요청 ${formatNumber(stats.reservationNotRequestedCount, "건")}`}
        />
      </div>
      <div className="dashboard-grid">
        <Panel
          title="고객 반응 퍼널"
          description={`조회 대비 예약 전환율 ${rate(stats.reservationRequestCount, stats.menuViewCount)}`}
        >
          <Funnel rows={customerFunnel(stats)} />
        </Panel>
        <Panel
          title="디자이너 반응 퍼널"
          description={`예약 응답 대비 수락률 ${rate(stats.reservationAcceptCount, stats.designerResponseCount)}`}
        >
          <Funnel
            rateBasis="first"
            rows={[
              {
                label: "예약 응답",
                value: stats.designerResponseCount,
                color: FUNNEL_COLORS.blue,
              },
              {
                label: "수락",
                value: stats.reservationAcceptCount,
                color: FUNNEL_COLORS.green,
              },
              {
                label: "거절",
                value: stats.reservationRejectCount,
                color: FUNNEL_COLORS.orange,
              },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}

function MissedSummary({
  chat,
}: {
  chat: TimeSaleSummary["data"]["missedRequestChat"];
}) {
  return (
    <>
      <div className="dashboard-metrics three">
        <Metric
          label="놓친요청 받은 디자이너"
          markerSrc="/dashboard/consultation-created.svg"
          value={formatNumber(chat.missedRequestDesignerCount, "명")}
          detail={`예약요청일 기준 · 놓친요청 ${formatNumber(chat.missedRequestCount, "건")}`}
        />
        <Metric
          label="결제한 디자이너"
          markerSrc="/dashboard/consultation-answers.svg"
          value={formatNumber(chat.payingDesignerCount, "명")}
          detail={`놓친요청 받은 디자이너 대비 ${rate(chat.payingDesignerCount, chat.missedRequestDesignerCount)}`}
        />
        <Metric
          label="사용 몽"
          markerSrc="/dashboard/consultation-payment.svg"
          value={formatNumber(chat.usedMongAmount, "몽")}
          detail={`놓친요청 채팅 결제 ${formatNumber(chat.paymentCount, "건")}`}
        />
      </div>
      <div className="dashboard-metrics three">
        <Metric
          label="응답일 기준 · 놓친요청"
          value={formatNumber(chat.missedRequestCountByResponseDate, "건")}
          detail={`받은 디자이너 ${formatNumber(chat.missedRequestDesignerCountByResponseDate, "명")}`}
        />
        <Metric
          label="결제일 기준 · 결제 디자이너"
          value={formatNumber(chat.payingDesignerCountByPaymentDate, "명")}
        />
        <Metric
          label="결제일 기준 · 사용 몽"
          value={formatNumber(chat.usedMongAmountByPaymentDate, "몽")}
          detail={`결제 ${formatNumber(chat.paymentCountByPaymentDate, "건")}`}
        />
      </div>
    </>
  );
}

export default function ReviewSaleDashboard({
  range,
}: {
  range: DashboardDateRange;
}) {
  const query = useDashboardTimeSales(range);
  const summary = useDashboardTimeSaleSummary(range);
  const stats = summary.isSuccess ? summary.data.data : undefined;
  const days = ascending(query.data?.dataList ?? []);
  const chats = days.map((day) => ({
    dateKST: day.dateKST,
    ...day.missedRequestChat,
  }));
  return (
    <div className="dashboard-sections">
      <QueryState query={summary}>
        {stats && <SaleOverview stats={stats} />}
      </QueryState>
      <ReservationFeeStats
        range={range}
        total={stats?.reservationFee}
        days={query.isSuccess ? [...days].reverse() : undefined}
      />
      <QueryState query={query}>
        <Panel
          title="성과 추이"
          description="메뉴 조회(좌축) · 링크 클릭 및 예약요청일 기준 상태(우축)"
        >
          <TrendChart
            data={days}
            lines={[
              { key: "menuViewCount", label: "메뉴 조회", color: "#86868b" },
              {
                key: "reservationLinkClickCount",
                label: "링크 클릭",
                color: "#007aff",
                right: true,
              },
              {
                key: "reservationRequestCount",
                label: "예약 요청",
                color: "#34b878",
                right: true,
              },
              {
                key: "reservationAcceptCount",
                label: "예약 수락",
                color: "#8b5cf6",
                right: true,
              },
              {
                key: "reservationRejectCount",
                label: "예약 거절",
                color: "#dc2626",
                right: true,
              },
              {
                key: "reservationAutoCancelCount",
                label: "자동취소",
                color: "#d97706",
                right: true,
              },
              {
                key: "reservationDirectCancelCount",
                label: "직접취소",
                color: "#0891b2",
                right: true,
              },
              {
                key: "reservationCancelCount",
                label: "전체 취소",
                color: "#be185d",
                right: true,
              },
            ]}
          />
        </Panel>
      </QueryState>
      <ServiceReviewStats
        stats={stats}
        days={query.isSuccess ? days : undefined}
      />
      <section
        className="dashboard-sections missed-request-section"
        aria-label="놓친요청"
      >
        <div className="dashboard-section-title missed-request-heading">
          <h2>놓친요청</h2>
          <span>예약요청일 기준 · 응답일과 결제일 기준은 별도 표시</span>
        </div>
        {stats && <MissedSummary chat={stats.missedRequestChat} />}
        {query.isSuccess && (
          <div className="dashboard-grid">
            <Panel
              title="일별 놓친요청"
              description="예약요청일과 고객 응답일 비교"
            >
              <TrendChart
                data={chats}
                unit="건"
                lines={[
                  {
                    key: "missedRequestCount",
                    label: "예약요청일",
                    color: "#8b5cf6",
                  },
                  {
                    key: "missedRequestCountByResponseDate",
                    label: "응답일",
                    color: "#007aff",
                  },
                ]}
              />
            </Panel>
            <Panel title="일별 결제 건수" description="놓친요청 채팅 결제">
              <TrendChart
                data={chats}
                unit="건"
                lines={[
                  {
                    key: "paymentCount",
                    label: "예약요청일",
                    color: "#8b5cf6",
                  },
                  {
                    key: "paymentCountByPaymentDate",
                    label: "결제일",
                    color: "#007aff",
                  },
                ]}
              />
            </Panel>
          </div>
        )}
      </section>
      {stats && (
        <>
          <div className="dashboard-grid">
            <Panel title="고객 미요청 사유" description="예약요청일 기준">
              <Ranking
                rows={reasonRanking(stats.reservationNotRequestedCounts)}
              />
            </Panel>
            <Panel title="디자이너 거절 사유" description="예약요청일 기준">
              <Ranking
                rows={reasonRanking(stats.designerRejectCounts)}
                color="#ff453a"
              />
            </Panel>
          </div>
          <Panel
            title="고객 미요청 · 직접 입력 사유"
            description="‘기타 직접 입력’으로 남긴 사유"
          >
            <Ranking
              rows={groupValues(
                stats.reservationNotRequestedEtcTextList,
                (text) => text,
                () => 1,
              )}
            />
          </Panel>
        </>
      )}
    </div>
  );
}
