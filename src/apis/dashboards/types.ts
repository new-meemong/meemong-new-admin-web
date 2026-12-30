import type { SuspensionType } from "@/apis/timeSaleMenus/reservation-requests";
import type { ReservationFee } from "@/models/timeSaleMenus";
export type DashboardRole = "model" | "designer" | "unknown";
export type DashboardRoleFilter = "all" | "model" | "designer";
export type RoleCounts = Record<DashboardRole, number>;
export type Coverage = "complete" | "partial" | "unavailable";
export type DashboardDateRange = { startDateKST: string; endDateKST: string };
export type DashboardMeta = DashboardDateRange & { timezone: string };
export type DailyStatistics<T, M = DashboardMeta> = {
  meta: M;
  dataCount: number;
  dataList: T[];
};
export type UserDay = {
  dateKST: string;
  joinedCounts: RoleCounts;
  withdrawnCounts: RoleCounts;
  dauCounts: Record<DashboardRole, number | null>;
  mauCounts: Record<DashboardRole, number | null>;
  activityCoverage: Coverage;
  mauCoverage: Coverage;
};
export type UserStatistics = DailyStatistics<
  UserDay,
  DashboardMeta & {
    activityTrackingStartedAt: string | null;
    mauDefinition: "calendarMonthToDate";
    todayIsProvisional: boolean;
  }
> & { currentMemberCounts: RoleCounts };
export type RetentionBucket = {
  lowerSeconds: number;
  upperSeconds: number | null;
  count: number;
};
export type WithdrawalDay = {
  dateKST: string;
  count: number;
  countsByRole: RoleCounts;
  retentionBuckets: Record<string, RetentionBucket>;
  unknownRetentionCount: number;
  reasonCounts: Record<string, number>;
  freeTextList: { text: string; role: DashboardRole }[];
};
export type WithdrawalStatistics = DailyStatistics<
  WithdrawalDay,
  DashboardMeta & { structuredReasons: string[] }
>;
export type PaymentTotals = {
  unit: "KRW";
  purchaseCount: number;
  refundedCount: number;
  totalPaymentAmountKRW: number | null;
  refundedPaymentAmountKRW: number | null;
  knownTotalPaymentAmountKRW: number;
  unknownTotalPaymentCount: number;
};
export type ChargeTotals = PaymentTotals & {
  totalChargedMongAmount: number;
  totalChargedMongBaseAmount: number | null;
  totalChargedMongBonusAmount: number | null;
};
export type ChargeItem = ChargeTotals & {
  role: DashboardRole;
  platform: string;
  productId: string | null;
  chargedMongBaseAmount: number | null;
  chargedMongAmount: number;
  chargedMongBonusAmount: number | null;
  paymentAmountKRW: number | null;
  mongPresetId: number | null;
};
export type UsageTotals = {
  unit: "MONG";
  purchaseCount: number;
  refundedCount: number;
  totalUsedMongAmount: number;
  refundedUsedMongAmount: number;
};
export type UsageItem = UsageTotals & {
  role: DashboardRole;
  subType: string;
  title: string | null;
  usedMongAmount: number;
};
export type RewardTotals = {
  unit: "MONG";
  rewardCount: number;
  totalRewardedMongAmount: number;
};
export type RewardItem = RewardTotals & {
  role: DashboardRole;
  subType: string;
  title: string | null;
  rewardedMongAmount: number;
};
export type MongTotalsDay = {
  dateKST: string;
  chargedTotals: ChargeTotals;
  usedTotals: UsageTotals;
  rewardedTotals: RewardTotals;
};
export type MongDay = MongTotalsDay & {
  chargedItems: Record<string, ChargeItem>;
  usedItems: Record<string, UsageItem>;
  rewardedItems: Record<string, RewardItem>;
};
export type PassItem = PaymentTotals & {
  role: "model";
  platform: string;
  productId: string | null;
  duration: number | null;
  paymentAmountKRW: number | null;
};
type ActivePassItem = { days: number | null; activePassCount: number };
export type GrowthPassDay = {
  dateKST: string;
  activeUserCount: number;
  activeItemList: (ActivePassItem & {
    totalPaymentMongAmount: number | null;
  })[];
  purchasedItemList: {
    days: number;
    purchaseCount: number;
    totalPaymentMongAmount: number | null;
  }[];
  totals: { purchaseCount: number; totalPaymentMongAmount: number | null };
};
export type PassDay = {
  activeUserCount: number;
  activeItemList: (ActivePassItem & { totalPaymentAmountKRW: number | null })[];
  dateKST: string;
  items: Record<string, PassItem>;
  totals: PaymentTotals;
};
export type ReservationStatistics = {
  reservationRequestCount: number;
  reservationWaitingCount: number;
  reservationAcceptCount: number;
  reservationAcceptedPastCount: number;
  reservationCancelCount: number;
  reservationAutoCancelCount: number;
  reservationDirectCancelCount: number;
  reviewCount: number;
  designerReviewCount: number;
  modelReviewCount: number;
  reviewCountByReviewDate: number;
  designerReviewCountByReviewDate: number;
  modelReviewCountByReviewDate: number;
};
export type ReservationDay = ReservationStatistics & { dateKST: string };
export type ReservationSummary = {
  meta: DashboardMeta;
  data: ReservationStatistics;
};

type TimeSaleStatistics = ReservationStatistics & {
  reservationFee?: ReservationFee & { freeUseCount?: number };
  menuViewCount: number;
  reservationLinkClickCount: number;
  reservationRequestCounts: {
    NAVER_RESERVED: number;
    OTHER_TIME_RESERVED: number;
  };
  reservationNotRequestedCount: number;
  reservationNotRequestedCounts: Record<string, number>;
  reservationNotRequestedEtcTextList: string[];
  designerResponseCount: number;
  designerRejectCounts: Record<string, number>;
  reservationRejectCount: number;
  missedRequestChat: {
    paymentCount: number;
    usedMongAmount: number;
    missedRequestCount: number;
    missedRequestDesignerCount: number;
    payingDesignerCount: number;
    paymentCountByPaymentDate: number;
    usedMongAmountByPaymentDate: number;
    payingDesignerCountByPaymentDate: number;
    missedRequestCountByResponseDate: number;
    missedRequestDesignerCountByResponseDate: number;
  };
};
export type TimeSaleDay = TimeSaleStatistics & { dateKST: string };
export type TimeSaleSummary = {
  meta: DashboardMeta;
  data: TimeSaleStatistics & {
    // current 배포 전 응답에는 활성 수 두 개만 최상위에 있다.
    activeDesignerCount?: number;
    activeMenuCount?: number;
    current?: {
      activeDesignerCount: number;
      activeMenuCount: number;
      exposureSuspendedDesignerCount: number;
      exposureSuspendedDesignerList: {
        suspensionType?: SuspensionType | null;
        designerInfoTimeSaleExposureSuspensionExpiresAt?: string | null;
        timeSaleMenuReservationRequestIdList?: number[] | null;
        userId: number;
        displayName?: string | null;
        // 서버의 구버전 호환 변환이 적용된 응답은 첫 글자가 대문자다.
        DisplayName?: string | null;
        companyName: string | null;
      }[];
    };
  };
};
type Preset = {
  id: number;
  title: string;
  price: number;
  unit: "KRW" | "MONG";
};
export type DashboardPresets = {
  data: {
    mongPresets: (Preset & {
      mongAmount: number;
      mongBonusAmount: number;
      mongBaseAmount: number;
      platform: string;
      productId: string;
      isFirstPurchase: boolean;
    })[];
    adBlockPresets: (Preset & {
      duration: number;
      platform: string;
      productId: string;
    })[];
    mongConsumePresets: (Preset & { type: string; subType: string })[];
    growthPassPresets: (Preset & { amountDays: number; platform: string })[];
  };
};

/** 원화 결제 통계의 금액·건수·환불 필드입니다. 확인 불가 금액은 null입니다. */
export type KrwPaymentTotals = {
  purchaseCount: number;
  knownRefundedCount: number;
  unknownRefundStatusCount: number;
  knownTotalPaymentAmountKRW: number;
  unknownTotalPaymentCount: number;
  knownRefundedPaymentAmountKRW: number;
  unknownRefundedPaymentCount: number;
  refundedCount: number | null;
  totalPaymentAmountKRW: number | null;
  refundedPaymentAmountKRW: number | null;
  netPaymentAmountKRW: number | null;
};
export type PaymentCategory =
  | "MONG_CHARGE"
  | "MEEMONG_PASS"
  | "THUNDER"
  | "V3_HAIR_CONSULTATION";
export type PaymentStatisticsItem = KrwPaymentTotals & {
  paymentCategory: PaymentCategory;
  platform: string;
  productId: string | null;
};
export type PaymentStatisticsDay = {
  dateKST: string;
  totals: KrwPaymentTotals;
  itemList: PaymentStatisticsItem[];
};
export type PaymentStatistics = DailyStatistics<PaymentStatisticsDay>;

export type V3StorePayment = Omit<
  KrwPaymentTotals,
  "knownRefundedCount" | "unknownRefundStatusCount" | "netPaymentAmountKRW"
>;
export type V3MongPayment = {
  purchaseCount: number;
  knownRefundedCount: number;
  unknownRefundStatusCount: number;
  totalUsedMongAmount: number;
  knownRefundedUsedMongAmount: number;
  refundedCount: number | null;
  refundedUsedMongAmount: number | null;
  netUsedMongAmount: number | null;
};
export type V3Rating = {
  ratingCountList: { rating: number; count: number }[];
  ratedAnswerCount: number;
  averageRating: number | null;
};
export type V3HairConsultationDay = {
  dateKST: string;
  deepStatistics: {
    createdConsultationCount: number;
    createdAnswerCount: number;
    /** 서버 dev에 먼저 추가된 필드라 서버 배포 순서에 따라 응답에 없을 수 있습니다. */
    openedChatChannelCount?: number;
    paidConsultationCount: number;
    paymentRate: number | null;
    storePayment: V3StorePayment;
    rating: V3Rating;
    mongPayment: V3MongPayment;
  };
  quickStatistics: {
    createdConsultationCount: number;
    createdAnswerCount: number;
    openedChatChannelCount?: number;
    mongPayment: V3MongPayment;
  };
};
export type V3HairConsultationStatistics =
  DailyStatistics<V3HairConsultationDay>;
type V3AnswerSummary = {
  createdConsultationCount: number;
  answeredConsultationCount: number;
  answerCount: number;
  answerRate: number | null;
  openedChatChannelCount?: number;
  mongPayment: V3MongPayment;
};
export type V3HairConsultationSummaryFilters = DashboardDateRange & {
  userId?: number;
  phone?: string;
  searchType?: "PHONE" | "NAME";
  searchKeyword?: string;
  consultationType?: "DEEP";
  visibility?: "ALL" | "VISIBLE" | "WITHDRAWN";
};
export type V3HairConsultationSummary = {
  meta: DashboardMeta;
  data: {
    deepStatistics: V3AnswerSummary & {
      paidConsultationCount: number;
      paymentRate: number | null;
      storePayment: V3StorePayment;
      rating: V3Rating;
    };
    quickStatistics: V3AnswerSummary;
  };
};
