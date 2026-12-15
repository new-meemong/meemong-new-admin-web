import { fetcher } from "@/apis/core";
import type {
  DailyStatistics,
  DashboardDateRange,
  DashboardPresets,
  MongDay,
  MongTotalsDay,
  PassDay,
  ReservationDay,
  ReservationSummary,
  TimeSaleDay,
  TimeSaleSummary,
  UserStatistics,
  WithdrawalStatistics,
  GrowthPassDay,
  PaymentStatistics,
  V3HairConsultationStatistics,
  V3HairConsultationSummary,
  V3HairConsultationSummaryFilters,
} from "./types";

const BASE_URL = "/api/v1/un-auth/dashboards";
const getStatistics = <T>(
  endpoint: string,
  range: DashboardDateRange,
  signal?: AbortSignal,
) => fetcher<T>(`${BASE_URL}/${endpoint}`, { query: { ...range }, signal });

export const dashboardAPI = {
  presets: (signal?: AbortSignal) =>
    fetcher<DashboardPresets>(`${BASE_URL}/presets`, { signal }),
  users: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<UserStatistics>("user-statistics", range, signal),
  withdrawals: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<WithdrawalStatistics>("withdrawal-statistics", range, signal),
  mong: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<DailyStatistics<MongDay>>("mong-statistics", range, signal),
  mongTotals: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<DailyStatistics<MongTotalsDay>>(
      "mong-statistics/totals",
      range,
      signal,
    ),
  payments: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<PaymentStatistics>("payment-statistics", range, signal),
  hairConsultations: (range: DashboardDateRange, signal?: AbortSignal) =>
    getStatistics<V3HairConsultationStatistics>(
      "v3-hair-consultation-statistics",
      range,
      signal,
    ),
  hairConsultationSummary: (
    filters: V3HairConsultationSummaryFilters,
    signal?: AbortSignal,
  ) =>
    fetcher<V3HairConsultationSummary>(
      `${BASE_URL}/v3-hair-consultation-statistics/summary`,
      { query: { ...filters }, auth: false, signal },
    ),
  growthPasses: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<DailyStatistics<GrowthPassDay>>(
      `${BASE_URL}/growth-pass-statistics`,
      {
        query: { startDateKST, endDateKST },
        auth: false,
        signal,
      },
    ),
  passes: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<DailyStatistics<PassDay>>(`${BASE_URL}/meemong-pass-statistics`, {
      query: { startDateKST, endDateKST },
      auth: false,
      signal,
    }),
  reservations: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<DailyStatistics<ReservationDay>>(
      `${BASE_URL}/reservation-statistics`,
      {
        query: { startDateKST, endDateKST },
        auth: false,
        signal,
      },
    ),
  reservationSummary: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<ReservationSummary>(`${BASE_URL}/reservation-statistics/summary`, {
      query: { startDateKST, endDateKST },
      auth: false,
      signal,
    }),
  timeSales: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<DailyStatistics<TimeSaleDay>>(
      `${BASE_URL}/time-sale-menu-statistics`,
      {
        query: { startDateKST, endDateKST },
        auth: false,
        signal,
      },
    ),
  timeSaleSummary: (
    { startDateKST, endDateKST }: DashboardDateRange,
    signal?: AbortSignal,
  ) =>
    fetcher<TimeSaleSummary>(`${BASE_URL}/time-sale-menu-statistics/summary`, {
      query: { startDateKST, endDateKST },
      auth: false,
      signal,
    }),
};
