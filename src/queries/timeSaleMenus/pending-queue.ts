import { timeSaleMenuAPI } from "@/apis/timeSaleMenus";
import type { ITimeSaleMenu } from "@/models/timeSaleMenus";

// 서버의 대기 순서는 접수 시각 오름차순, 동률이면 메뉴 ID 내림차순이다.
// 판정 저장으로 현재 행이 사라져도 상세에서 본 접수 시각이 이동 기준이다.
export async function nextPendingMenu(
  current: ITimeSaleMenu,
  size: number,
  wrap: boolean,
) {
  const submitted = current.priceVerification?.submittedAt;
  let first: ITimeSaleMenu | undefined;
  let page = 1;
  let totalCount: number;
  do {
    const result = await timeSaleMenuAPI.getAll({
      priceVerificationStatus: "PENDING",
      orderBy: "priceVerificationWaitingAsc",
      page,
      size,
    });
    totalCount = result.totalCount;
    first ??= result.content.find((item) => item.id !== current.id);
    const menu = result.content.find((item) => {
      if (item.id === current.id) return false;
      const date = item.priceVerification?.submittedAt;
      if (!submitted || !date) return true;
      const elapsed = Date.parse(date) - Date.parse(submitted);
      return elapsed > 0 || (elapsed === 0 && item.id < current.id);
    });
    if (menu) return { menu, page, totalCount };
    if (!result.content.length) break;
    page++;
  } while ((page - 1) * size < totalCount);
  return { menu: wrap ? first : undefined, page: 1, totalCount };
}
