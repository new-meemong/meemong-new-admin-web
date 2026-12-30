import { FeeRefunds } from "./fee-refunds";
import type { DashboardDateRange, TimeSaleDay } from "@/apis/dashboards/types";
import { reservationFeeMetrics } from "@/utils/timeSaleMenus";
import { Metric, Panel } from "./dashboard-widgets";
import { formatNumber } from "./statistics";

export function ReservationFeeStats({
  range,
  total,
  days,
}: {
  range: DashboardDateRange;
  total?: TimeSaleDay["reservationFee"];
  days?: Pick<TimeSaleDay, "dateKST" | "reservationFee">[];
}) {
  return (
    <>
      <div className="dashboard-section-title">
        <h2>리뷰특가 예약 수수료</h2>
        <span>
          무료 수락은 사용일, 몽은 실제 차감·반환일 기준 (KST) · 놓친요청 채팅
          결제 제외
        </span>
      </div>
      <div className="dashboard-metrics four">
        {reservationFeeMetrics.map(({ label, amount }) => (
          <Metric
            key={amount}
            label={`기간 ${label}`}
            value={
              amount === "refundedMongAmount" && total?.[amount] ? (
                <FeeRefunds
                  filters={{
                    refundedAtStartKST: range.startDateKST,
                    refundedAtEndKST: range.endDateKST,
                  }}
                >
                  {formatNumber(total[amount], "몽")}
                </FeeRefunds>
              ) : (
                formatNumber(total?.[amount], "몽")
              )
            }
          />
        ))}
        <Metric
          label="기간 무료 수락 횟수"
          value={formatNumber(total?.freeUseCount, "회")}
        />
      </div>
      {days && (
        <Panel
          title="일별 예약 수수료"
          description="순소비량은 차감량에서 반환량을 뺀 값입니다."
        >
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>처리일 (KST)</th>
                  {reservationFeeMetrics.map(({ label }) => (
                    <th key={label}>{label}</th>
                  ))}
                  <th>무료 수락 횟수</th>
                </tr>
              </thead>
              <tbody>
                {days.map(({ dateKST, reservationFee }) => (
                  <tr key={dateKST}>
                    <td>{dateKST}</td>
                    {reservationFeeMetrics.map(({ amount }) => (
                      <td key={amount}>
                        {amount === "refundedMongAmount" &&
                        reservationFee?.[amount] ? (
                          <FeeRefunds
                            filters={{
                              refundedAtStartKST: dateKST,
                              refundedAtEndKST: dateKST,
                            }}
                          >
                            {formatNumber(reservationFee[amount], "몽")}
                          </FeeRefunds>
                        ) : (
                          formatNumber(reservationFee?.[amount], "몽")
                        )}
                      </td>
                    ))}
                    <td>{formatNumber(reservationFee?.freeUseCount, "회")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
