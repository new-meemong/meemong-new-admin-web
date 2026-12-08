"use client";
import { useDashboardFilter } from "./dashboard-filters";
import { useDashboardGrowthPasses } from "@/queries/dashboards";
import type { DashboardDateRange } from "@/apis/dashboards/types";
import { PassDetails } from "./pass-details";
import { ascending, formatNumber, sumKnown } from "./statistics";
import { Panel, QueryState, Segments, TrendChart } from "./dashboard-widgets";

const COLORS = [
  "#eab308",
  "#3b82f6",
  "#22c55e",
  "#f97316",
  "#ef4444",
  "#a855f7",
  "#818cf8",
  "#6b7280",
];
export default function GrowthPassTrend({
  range,
}: {
  range: DashboardDateRange;
}) {
  const query = useDashboardGrowthPasses(range);
  const [period, setPeriod] = useDashboardFilter("growthPeriod", "all", [
    "all",
    "7",
    "30",
  ]);
  const days = ascending(query.data?.dataList ?? []);
  const visible = period === "all" ? days : days.slice(-Number(period));
  const durations = [
    ...new Set(
      days.flatMap((day) => day.activeItemList.map((item) => item.days)),
    ),
  ].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const series = visible.map((day) => ({
    dateKST: day.dateKST,
    activeUsers: day.activeUserCount,
    purchases: day.totals.purchaseCount,
    ...Object.fromEntries(
      durations.map((duration) => [
        `days${duration}`,
        day.activeItemList.find((item) => item.days === duration)
          ?.activePassCount ?? 0,
      ]),
    ),
  }));
  const latest = days.at(-1);
  const purchaseAmount = sumKnown(
    visible.map((day) => day.totals.totalPaymentMongAmount),
  );
  return (
    <Panel
      title="성장패스 활성 추이"
      description={`${latest?.dateKST ?? "최신 일자"} 활성 이용자 ${formatNumber(latest?.activeUserCount, "명")}`}
      action={
        <Segments
          label="성장패스 추이 기간"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "all", label: "전체" },
            { value: "30", label: "30일" },
            { value: "7", label: "7일" },
          ]}
        />
      }
    >
      <QueryState query={query}>
        <TrendChart
          selectionKey="growthHidden"
          selectableLines
          height={340}
          data={series}
          lines={[
            { key: "activeUsers", label: "활성 이용자(명)", color: "#1d1d1f" },
            { key: "purchases", label: "오늘구매수", color: "#008080" },
            ...durations.map((duration, index) => ({
              key: `days${duration}`,
              label:
                duration === null ? "기간 미확인(건)" : `${duration}일권(건)`,
              color: COLORS[index % COLORS.length],
            })),
          ]}
        />
        <p className="dashboard-note">
          {visible[0]?.dateKST} ~ {latest?.dateKST} 구매 합계{" "}
          {purchaseAmount === null
            ? "미확인"
            : formatNumber(purchaseAmount, "몽")}
        </p>
        <p className="dashboard-note">
          활성 이용자는 중복을 제외한 인원입니다. 그래프의 기간권별 선은 해당
          날짜에 활성인 패스 수를, 아래 표는 그날 구매한 패스 수를 보여줍니다.
        </p>
        <PassDetails
          title="일자별 성장패스 구매 내역"
          countLabel="구매 수"
          amountLabel="구매 결제액"
          unit="몽"
          days={visible.map((day) => ({
            dateKST: day.dateKST,
            items: day.purchasedItemList.map((item) => ({
              days: item.days,
              count: item.purchaseCount,
              amount: item.totalPaymentMongAmount,
            })),
          }))}
        />
      </QueryState>
    </Panel>
  );
}
