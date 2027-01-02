import type { VerificationStatus } from "@/models/timeSaleMenus";

export function supportsDeletion(status?: VerificationStatus) {
  return (
    status === "PENDING" ||
    status === "VERIFIED" ||
    status === "REJECTED" ||
    status === "CANCELED"
  );
}

export interface DeletionNotice {
  codes: string[];
  custom: string;
}

export const verificationReasons = [
  ["MENU_OR_PRICE_NOT_VISIBLE", "메뉴 이름·가격이 안 보임"],
  ["PRICE_MISMATCH", "가격 수정필요"],
  ["NOT_NAVER_RESERVATION", "네이버 예약 화면 아님"],
  ["OWNERSHIP_UNCLEAR", "본인 메뉴 확인 불가"],
  ["DIFFERENT_TREATMENT", "다른 시술"],
  ["NAVER_PRICE_CHANGED", "네이버 가격 바뀜"],
  ["NOT_CHEAPER_THAN_NAVER", "네이버보다 저렴하지 않음"],
  ["CUSTOM", "직접 입력"],
] as const;

// 홍보성 메뉴 안내는 삭제 메시지 전용이며 판정 API의 사유 코드로 보낼 수 없다.
export const deletionReasons = [
  ["NO_DISCOUNT", "할인 없이 홍보 목적으로 등록된 메뉴"],
  ...verificationReasons,
] as const;
