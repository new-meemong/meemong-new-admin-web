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
export type PassDay = {
  dateKST: string;
  items: Record<string, PassItem>;
  totals: PaymentTotals;
};
type MissedRequestChat = {
  paymentCount: number;
  totalUsedMongAmount: number;
  missedRequestCount: number;
  missedRequestDesignerCount: number;
  payingDesignerCount: number;
};
export type TimeSaleSummary = {
  meta: DashboardMeta;
  data: { missedRequestChat: MissedRequestChat };
};
export type TimeSaleDay = {
  dateKST: string;
  totals: {
    activeDesignerCount: number;
    totalActiveMenuCount: number;
    totalViewCount: number;
    totalLinkClickCount: number;
    reservationCancelCount: number;
  };
  model: {
    totalResponseCount: number;
    reservedCount: number;
    reservedOtherTimeCount: number;
    rejectCount: number;
    rejectCounts: Record<string, number>;
    rejectEtcTextList: string[];
  };
  designer: {
    missedRequestChat: MissedRequestChat;
    totalReservationCount: number;
    acceptCount: number;
    rejectCount: number;
    rejectCounts: Record<string, number>;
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

/** 기존 상세 통계는 날짜·시간 문자열과 종료 시각 미포함 범위를 반환합니다. */
export type LegacyMongDetailsResponse = {
  meta: { startDateKST: string; endDateKST: string };
  dataCount: number;
  dataList: {
    dateKST: string;
    chargeCount: number;
    chargeTotalMong: number;
    chargeCountByType: Record<string, number>;
    chargeMongByType: Record<string, number>;
    rewardCount: number;
    rewardTotalMong: number;
    rewardCountByType: Record<string, number>;
    rewardMongByType: Record<string, number>;
    usedCount: number;
    usedTotalMong: number;
    usedCountByType: Record<string, number>;
    usedMongByType: Record<string, number>;
  }[];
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
