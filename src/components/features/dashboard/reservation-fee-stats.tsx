import type { ReservationFee } from "@/models/timeSaleMenus";
import { reservationFeeMetrics } from "@/utils/timeSaleMenus";
import { Metric, Panel } from "./dashboard-widgets";
import { formatNumber } from "./statistics";

export function ReservationFeeStats({
  total,
  days,
}: {
  total?: ReservationFee;
  days?: { dateKST: string; reservationFee?: ReservationFee }[];
}) {
  return (
    <>
      <div className="dashboard-section-title">
        <h2>리뷰특가 예약 수수료</h2>
        <span>
          실제 차감·반환일 기준 (KST) · 무료 수락 및 놓친요청 채팅 결제 제외
        </span>
      </div>
      <div className="dashboard-metrics three">
        {reservationFeeMetrics.map(({ label, amount }) => (
          <Metric
            key={amount}
            label={`기간 ${label}`}
            value={formatNumber(total?.[amount], "몽")}
          />
        ))}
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
                </tr>
              </thead>
              <tbody>
                {days.map(({ dateKST, reservationFee }) => (
                  <tr key={dateKST}>
                    <td>{dateKST}</td>
                    {reservationFeeMetrics.map(({ amount }) => (
                      <td key={amount}>
                        {formatNumber(reservationFee?.[amount], "몽")}
                      </td>
                    ))}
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
