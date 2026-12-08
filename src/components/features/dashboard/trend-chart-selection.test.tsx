// @vitest-environment jsdom
import { act, cloneElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { TrendChart } from "./dashboard-widgets";

vi.mock("recharts", async (load) => ({
  ...(await load<typeof import("recharts")>()),
  // jsdom has no layout. Give the real LineChart a measured viewport.
  ResponsiveContainer: ({
    children,
  }: {
    children: ReactElement<{ width: number; height: number }>;
  }) => cloneElement(children, { width: 700, height: 340 }),
}));

it("shows all series initially and lets each checkbox remove and restore its plotted line", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const lines = [
    { key: "buyers", label: "활성 이용자(명)", color: "#123456" },
    { key: "days90", label: "90일권(건)", color: "#654321" },
  ];
  const data = [
    { dateKST: "2026-12-02", buyers: 1, days90: 3 },
    { dateKST: "2026-12-03", buyers: 2, days90: 4 },
  ];
  const strokes = () =>
    [...host.querySelectorAll(".recharts-line-curve")].map((line) =>
      line.getAttribute("stroke"),
    );
  try {
    await act(async () =>
      root.render(
        <TrendChart
          selectableLines
          selectionKey="growthHidden"
          data={data}
          lines={lines}
        />,
      ),
    );
    const boxes = [
      ...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    ];
    expect(boxes.map((box) => box.checked)).toEqual([true, true]);
    expect(strokes()).toEqual(lines.map((line) => line.color));
    await act(async () => boxes[0].click());
    expect(strokes()).toEqual([lines[1].color]);
    await act(async () => boxes[1].click());
    expect(strokes()).toEqual([]);
    expect(host.textContent).toContain("표시할 항목을 선택해 주세요.");
    await act(async () => boxes[0].click());
    expect(strokes()).toEqual([lines[0].color]);
    const buttons = [...host.querySelectorAll("fieldset button")];
    const selectAll = buttons.find(
      (button) => button.textContent === "전체선택",
    ) as HTMLButtonElement;
    const clearAll = buttons.find(
      (button) => button.textContent === "전체 해제",
    ) as HTMLButtonElement;
    await act(async () => clearAll.click());
    expect(boxes.map((box) => box.checked)).toEqual([false, false]);
    expect(strokes()).toEqual([]);
    expect(clearAll.disabled).toBe(true);
    await act(async () => selectAll.click());
    expect(boxes.map((box) => box.checked)).toEqual([true, true]);
    expect(strokes()).toEqual(lines.map((line) => line.color));
    expect(selectAll.disabled).toBe(true);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
