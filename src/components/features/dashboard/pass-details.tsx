import { formatNumber } from "./statistics";

export function PassDetails({
  title,
  countLabel,
  amountLabel,
  days,
  unit,
}: {
  title: string;
  countLabel: string;
  amountLabel: string;
  days: {
    dateKST: string;
    items: {
      days: number | null;
      count: number;
      amount: number | null;
    }[];
  }[];
  unit: "몽" | "원";
}) {
  return (
    <details>
      <summary>{title}</summary>
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>
              <th>날짜</th>
              <th>이용 기간</th>
              <th>{countLabel}</th>
              <th>{amountLabel}</th>
            </tr>
          </thead>
          <tbody>
            {days.flatMap((day) =>
              day.items.length
                ? day.items.map((item) => (
                    <tr key={`${day.dateKST}-${item.days}`}>
                      <td>{day.dateKST}</td>
                      <td>
                        {item.days === null ? "미확인" : `${item.days}일`}
                      </td>
                      <td>{formatNumber(item.count, "건")}</td>
                      <td>
                        {item.amount === null
                          ? "미확인"
                          : formatNumber(item.amount, unit)}
                      </td>
                    </tr>
                  ))
                : [
                    <tr key={day.dateKST}>
                      <td>{day.dateKST}</td>
                      <td>—</td>
                      <td>0건</td>
                      <td>{formatNumber(0, unit)}</td>
                    </tr>,
                  ],
            )}
          </tbody>
        </table>
      </div>
    </details>
  );
}
