"use client";
import { FeeRefunds } from "@/components/features/dashboard/fee-refunds";
import { detailId, useDetailParams, selectPost } from "@/lib/detail-url";

import useContentSearchInput, {
  getContentSearchQuery,
} from "../hooks/useContentSearchInput";

import { ColumnDef, Row } from "@tanstack/react-table";
import React, { useCallback, useState } from "react";

import CommonPagination from "@/components/shared/common-pagination";
import CommonTable from "@/components/shared/common-table";
import { DEFAULT_PAGINATION } from "@/components/shared/common-pagination/contants";
import {
  ITimeSaleMenu,
  verificationLabels,
  VerificationStatus,
  TimeSaleMenuSearchType,
  TimeSaleMenuOrderBy,
  TimeSaleMenuTreatmentType,
  TIME_SALE_MENU_TREATMENT_TYPES,
} from "@/models/timeSaleMenus";
import {
  SearchForm,
  SearchFormInput,
  SearchFormSelectBox,
} from "@/components/shared/search-form";
import { nextPendingMenu } from "@/queries/timeSaleMenus/pending-queue";
import dynamic from "next/dynamic";
import { LoaderCircle } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  menuStoreName,
  formatMenuFee,
  reservationFeeMetrics,
  formatTimeSaleMenuReservationRate,
  formatTimeSaleMenuAnalysisTreatmentType,
} from "@/utils/timeSaleMenus";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/date";
import { formatPrice } from "@/utils/price";
import {
  useVerificationSummary,
  useGetTimeSaleMenusQuery,
} from "@/queries/timeSaleMenus";
import { useGetTimeSaleMenuByIdQuery } from "@/queries/timeSaleMenus";

const TimeSaleMenuDetailModal = dynamic(
  () =>
    import(
      "@/components/features/contents/contents-detail-modal/time-sale-menu-detail-modal"
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      >
        <div className="flex items-center gap-3 rounded-xl bg-white p-6 shadow-xl">
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          리뷰특가 상세를 불러오는 중입니다.
        </div>
      </div>
    ),
  },
);

type TimeSaleMenuFilterParams = {
  searchType: TimeSaleMenuSearchType | "USER_ID";
  verification: VerificationStatus | "ALL";
  searchKeyword: string;
  orderBy: TimeSaleMenuOrderBy;
  createdAtStartKST: string;
  createdAtEndKST: string;
  reservationRequestAcceptedAtStartKST: string;
  reservationRequestAcceptedAtEndKST: string;
  treatmentTypes: TimeSaleMenuTreatmentType[];
};

const DATE_RANGES = [
  { label: "등록일", start: "createdAtStartKST", end: "createdAtEndKST" },
  {
    label: "예약 수락일",
    start: "reservationRequestAcceptedAtStartKST",
    end: "reservationRequestAcceptedAtEndKST",
  },
] as const;

const DEFAULT_FILTER_PARAMS: TimeSaleMenuFilterParams = {
  verification: "ALL",
  searchType: "NICKNAME",
  searchKeyword: "",
  orderBy: "latest",
  createdAtStartKST: "",
  createdAtEndKST: "",
  reservationRequestAcceptedAtStartKST: "",
  reservationRequestAcceptedAtEndKST: "",
  treatmentTypes: [],
};

const SEARCH_TYPE_OPTIONS: {
  value: TimeSaleMenuSearchType | "USER_ID";
  label: string;
}[] = [
  { value: "USER_ID", label: "userId" },
  { value: "NICKNAME", label: "닉네임" },
  { value: "PHONE", label: "연락처" },
  { value: "TITLE", label: "제목" },
  { value: "CONTENT", label: "내용" },
  { value: "NAVER_RESERVATION_NOTICE", label: "예약안내" },
];

const menuColumns = (
  acceptedAtStartKST: string,
  acceptedAtEndKST: string,
): ColumnDef<ITimeSaleMenu>[] => [
  {
    accessorKey: "id",
    header: "메뉴 넘버",
    cell: (info) => info.getValue(),
    size: 100,
    enableSorting: false,
  },
  {
    id: "nickname",
    accessorFn: (item) =>
      item.userInfo?.displayName ?? item.designer?.displayName ?? "-",
    header: "닉네임",
    cell: (info) => info.getValue(),
    size: 130,
    enableSorting: false,
  },
  {
    id: "timeSalePosition",
    accessorFn: (item) => item.designer?.timeSalePosition ?? "-",
    header: "직급",
    cell: (info) => {
      const position = info.getValue() as string;
      return position === "원장점장" ? "원장·점장" : position || "-";
    },
    size: 90,
    enableSorting: false,
  },
  {
    accessorKey: "name",
    header: "제목",
    cell: (info) => (
      <span
        className="block truncate cursor-pointer text-secondary-foreground hover:underline"
        title={info.getValue() as string}
      >
        {info.getValue() as string}
      </span>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "treatmentType",
    header: "시술 종류",
    cell: (info) => {
      const label = formatTimeSaleMenuAnalysisTreatmentType(
        info.getValue() as string | null,
      );
      return (
        <span className="block whitespace-normal break-keep" title={label}>
          {label}
        </span>
      );
    },
    size: 88,
    enableSorting: false,
  },
  {
    id: "companyName",
    accessorFn: menuStoreName,
    header: "매장명",
    cell: (info) => {
      const name = info.getValue<string>();
      return (
        <span className="block truncate" title={name}>
          {name}
        </span>
      );
    },
    size: 180,
    enableSorting: false,
  },
  ...(
    [
      ["viewCount", "조회수"],
      ["reservationRequestCount", "요청수"],
      ["reservationAcceptedCount", "수락수"],
    ] as const
  ).map(
    ([accessorKey, header]): ColumnDef<ITimeSaleMenu> => ({
      accessorKey,
      header,
      size: 56,
      enableSorting: false,
      cell: (info) =>
        (info.getValue() as number | undefined)?.toLocaleString("ko-KR") ?? "-",
    }),
  ),
  ...reservationFeeMetrics.map(
    (metric): ColumnDef<ITimeSaleMenu> => ({
      id: metric.amount,
      header: `수수료 ${metric.label}`,
      size: 156,
      enableSorting: false,
      cell: ({ row }) => {
        const { reservationFee, designerUserId, id } = row.original;
        const value = formatMenuFee(reservationFee, metric);
        if (
          metric.amount !== "refundedMongAmount" ||
          !reservationFee?.refundedMongAmount ||
          !designerUserId
        )
          return value;
        return (
          <FeeRefunds
            filters={{
              designerUserId,
              timeSaleMenuId: id,
              acceptedAtStartKST: acceptedAtStartKST || undefined,
              acceptedAtEndKST: acceptedAtEndKST || undefined,
            }}
          >
            {value}
          </FeeRefunds>
        );
      },
    }),
  ),
  {
    accessorKey: "reservationRate",
    header: "예약률",
    cell: (info) =>
      formatTimeSaleMenuReservationRate(info.getValue() as number | undefined),
    size: 68,
    enableSorting: false,
  },
  {
    accessorKey: "discountPrice",
    header: "할인가",
    cell: (info) => formatPrice(info.getValue() as number),
    size: 88,
    enableSorting: false,
  },
  {
    accessorKey: "originalPrice",
    header: "원가",
    cell: (info) => formatPrice(info.getValue() as number),
    size: 88,
    enableSorting: false,
  },
  {
    id: "priceVerification",
    header: "정가 인증",
    size: 68,
    enableSorting: false,
    cell: ({ row }) =>
      row.original.priceVerification?.imageUrl
        ? verificationLabels[row.original.priceVerification.status]
        : "-",
  },
  {
    accessorKey: "createdAt",
    header: "등록일",
    cell: (info) => formatDate(info.getValue() as string, "YY.MM.DD") ?? "-",
    size: 72,
    enableSorting: false,
  },
  {
    accessorKey: "updatedAt",
    header: "최종수정일",
    size: 72,
    enableSorting: false,
    cell: (info) => formatDate(info.getValue() as string, "YY.MM.DD") ?? "-",
  },
];

interface TimeSaleMenuContentProps {
  className?: string;
}

export default function TimeSaleMenuContent({
  className,
}: TimeSaleMenuContentProps) {
  const postId = detailId(useDetailParams(), "postId");
  const [filters, setFilters] = useState<TimeSaleMenuFilterParams>(
    DEFAULT_FILTER_PARAMS,
  );
  const [submittedFilters, setSubmittedFilters] =
    useState<TimeSaleMenuFilterParams>(DEFAULT_FILTER_PARAMS);
  const {
    reservationRequestAcceptedAtStartKST: acceptedStart,
    reservationRequestAcceptedAtEndKST: acceptedEnd,
  } = submittedFilters;
  const columns = React.useMemo(
    () => menuColumns(acceptedStart, acceptedEnd),
    [acceptedStart, acceptedEnd],
  );
  const [page, setPage] = useState(DEFAULT_PAGINATION.page);
  const [size, setSize] = useState(DEFAULT_PAGINATION.size);

  const summary = useVerificationSummary();
  const verifiedMenus = useGetTimeSaleMenusQuery({
    priceVerificationStatus: "VERIFIED",
    page: 1,
    size: 1,
  });
  const [previous, setPrevious] = useState<{
    filters: TimeSaleMenuFilterParams;
    submitted: TimeSaleMenuFilterParams;
    page: number;
  } | null>(null);
  const togglePending = () => {
    if (previous) {
      setFilters(previous.filters);
      setSubmittedFilters(previous.submitted);
      setPage(previous.page);
      setPrevious(null);
    } else {
      setPrevious({ filters, submitted: submittedFilters, page });
      const pending = {
        ...DEFAULT_FILTER_PARAMS,
        verification: "PENDING",
        orderBy: "priceVerificationWaitingAsc",
      } as const;
      setFilters(pending);
      setSubmittedFilters(pending);
      setPage(1);
    }
    setFilterError("");
  };
  const searchInputProps = useContentSearchInput(
    filters.searchType,
    filters.searchKeyword,
  );
  const submittedSearchKeyword = submittedFilters.searchKeyword.trim();
  const getTimeSaleMenusQuery = useGetTimeSaleMenusQuery({
    ...getContentSearchQuery(
      submittedFilters.searchType,
      submittedSearchKeyword,
    ),
    priceVerificationStatus:
      submittedFilters.verification === "ALL"
        ? undefined
        : submittedFilters.verification,
    orderBy: submittedFilters.orderBy,
    createdAtStartKST: submittedFilters.createdAtStartKST,
    createdAtEndKST: submittedFilters.createdAtEndKST,
    reservationRequestAcceptedAtStartKST: acceptedStart,
    reservationRequestAcceptedAtEndKST: acceptedEnd,
    treatmentTypes: submittedFilters.treatmentTypes,
    page,
    size,
  });

  const totalCount = getTimeSaleMenusQuery.data?.totalCount;
  React.useEffect(() => {
    if (totalCount == null || getTimeSaleMenusQuery.isFetching) return;
    const lastPage = Math.max(1, Math.ceil(totalCount / size));
    if (page > lastPage) setPage(lastPage);
  }, [getTimeSaleMenusQuery.isFetching, page, size, totalCount]);

  const [filterError, setFilterError] = useState("");
  const handleSearch = useCallback(() => {
    for (const { label, start, end } of DATE_RANGES) {
      if (filters[start] && filters[end] && filters[start] > filters[end]) {
        setFilterError(`${label} 종료일은 시작일 이후로 선택해주세요.`);
        return;
      }
    }
    setFilterError("");
    const nextFilters = {
      ...filters,
      searchKeyword: filters.searchKeyword.trim(),
    };

    setPrevious(null);
    setFilters(nextFilters);
    setSubmittedFilters(nextFilters);
    setPage(DEFAULT_PAGINATION.page);
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilterError("");
    setPrevious(null);
    setFilters(DEFAULT_FILTER_PARAMS);
    setSubmittedFilters(DEFAULT_FILTER_PARAMS);
    setPage(DEFAULT_PAGINATION.page);
  }, []);

  const handleSearchTypeChange = useCallback(
    ({ value }: { key: keyof TimeSaleMenuFilterParams; value: string }) => {
      setFilters((previous) => ({
        ...previous,
        searchType: value as TimeSaleMenuSearchType | "USER_ID",
      }));
    },
    [],
  );

  const handleSearchKeywordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setFilters((previous) => ({
        ...previous,
        searchKeyword: event.target.value,
      }));
    },
    [],
  );

  const listed = getTimeSaleMenusQuery.data?.content?.find(
    (row) => row.id === postId,
  );
  const linked = useGetTimeSaleMenuByIdQuery(postId ?? 0, {
    enabled: Boolean(postId && !listed),
  });
  const selectedTimeSaleMenu = listed ?? linked.data;

  const handleClickRow = useCallback((row: Row<ITimeSaleMenu>) => {
    selectPost(row.original.id);
  }, []);

  const handleClose = useCallback(() => {
    selectPost(null);
  }, []);

  return (
    <div
      className={cn(
        "time-sale-menu-content flex min-w-0 flex-col gap-4",
        className,
      )}
    >
      <div className="flex items-center gap-3 rounded-lg bg-[#eaf2ff] px-4 py-3">
        <strong className="text-sm font-semibold text-[#1f2126]">
          정가 확인 중 {summary.data?.pendingCount ?? "–"}건
        </strong>
        {summary.data?.oldestWaitingDays != null && (
          <span className="text-[13px] text-[#6b7380]">
            가장 오래 기다린 건 {summary.data.oldestWaitingDays}일째
          </span>
        )}
        <Button
          className="ml-auto h-[30px] rounded-md border-[#d1d6de] bg-white px-3 text-[13px] font-semibold text-[#4f388a]"
          variant="outline"
          onClick={togglePending}
        >
          {previous ? "전체 보기로 돌아가기" : "확인 중만 보기"}
        </Button>
      </div>
      <SearchForm
        onSubmit={handleSearch}
        onRefresh={handleReset}
        className="h-auto w-full mb-0 [&_form]:w-full [&_.search-form-content]:w-full [&_.search-form-content]:min-w-0 [&_.search-form-content]:mr-0 [&_.search-form-content]:flex-wrap [&_.search-form-content]:gap-y-3"
      >
        <div className="flex w-full flex-wrap items-end gap-4">
          <SearchFormSelectBox<TimeSaleMenuFilterParams>
            name="orderBy"
            title="정렬"
            className="w-[230px]"
            value={filters.orderBy}
            onChange={({ value }) =>
              setFilters((previous) => ({
                ...previous,
                orderBy: value as TimeSaleMenuOrderBy,
              }))
            }
            options={[
              {
                value: "priceVerificationWaitingAsc",
                label: "정가 확인 대기 오래된 순",
              },
              { value: "latest", label: "최신순" },
              { value: "viewCountDesc", label: "조회수 높은 순" },
              {
                value: "reservationRequestCountDesc",
                label: "예약 요청수 높은 순",
              },
              {
                value: "reservationAcceptedCountDesc",
                label: "예약 수락수 높은 순",
              },
              { value: "reservationRateDesc", label: "예약률 높은 순" },
            ]}
          />
          {DATE_RANGES.map(({ label, start, end }) => (
            <React.Fragment key={start}>
              <label className="text-sm">
                {label} 시작 (KST)
                <Input
                  type="date"
                  value={filters[start]}
                  max={filters[end] || "9999-12-31"}
                  onChange={(event) => {
                    const value = event.target.value;
                    setFilters((previous) => ({ ...previous, [start]: value }));
                  }}
                />
              </label>
              <label className="text-sm">
                {label} 종료 (KST)
                <Input
                  type="date"
                  value={filters[end]}
                  min={filters[start] || undefined}
                  max="9999-12-31"
                  onChange={(event) => {
                    const value = event.target.value;
                    setFilters((previous) => ({ ...previous, [end]: value }));
                  }}
                />
              </label>
            </React.Fragment>
          ))}
          <div className="flex items-end gap-3">
            <SearchFormSelectBox<TimeSaleMenuFilterParams>
              name="verification"
              title="정가 인증"
              value={filters.verification}
              options={[
                { value: "ALL", label: "전체" },
                ...(["PENDING", "VERIFIED", "REJECTED"] as const).map(
                  (value) => ({ value, label: verificationLabels[value] }),
                ),
              ]}
              onChange={({ value }) =>
                setFilters((current) => ({
                  ...current,
                  verification:
                    value as TimeSaleMenuFilterParams["verification"],
                }))
              }
            />
            <span className="whitespace-nowrap pb-2 text-sm font-medium">
              인증완료전체:{" "}
              {verifiedMenus.data
                ? `${verifiedMenus.data.totalCount.toLocaleString("ko-KR")}개`
                : "–"}
            </span>
          </div>
        </div>
        <fieldset className="w-full">
          <legend className="mb-2 text-sm font-medium">
            시술 종류 (복수 선택 · 선택한 종류 중 하나에 해당 · 미선택 시 전체)
          </legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {TIME_SALE_MENU_TREATMENT_TYPES.map((type) => (
              <label key={type} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={filters.treatmentTypes.includes(type)}
                  onCheckedChange={(checked) =>
                    setFilters((previous) => ({
                      ...previous,
                      treatmentTypes:
                        checked === true
                          ? [...previous.treatmentTypes, type]
                          : previous.treatmentTypes.filter(
                              (value) => value !== type,
                            ),
                    }))
                  }
                />
                {formatTimeSaleMenuAnalysisTreatmentType(type)}
              </label>
            ))}
          </div>
        </fieldset>
        <SearchFormSelectBox<TimeSaleMenuFilterParams>
          name="searchType"
          className="w-[114px]"
          value={filters.searchType}
          onChange={handleSearchTypeChange}
          options={SEARCH_TYPE_OPTIONS}
        />
        <SearchFormInput<TimeSaleMenuFilterParams>
          aria-label="검색어"
          name="searchKeyword"
          {...searchInputProps}
          className="w-[165px]"
          onChange={handleSearchKeywordChange}
          value={filters.searchKeyword}
        />
      </SearchForm>

      {filterError && (
        <p role="alert" className="text-sm text-red-600">
          {filterError}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        조건을 선택한 후 검색 버튼을 누르면 적용됩니다. 조회수·요청수·수락수와
        예약률은 누적 기준입니다. 수수료는 예약 수락일 기준이며, 수락일을
        지정하지 않으면 전체 누적입니다.
      </p>
      {getTimeSaleMenusQuery.data && (
        <p role="status" className="min-h-5 text-sm text-muted-foreground">
          {getTimeSaleMenusQuery.isFetching
            ? "목록을 갱신하는 중입니다."
            : getTimeSaleMenusQuery.isError
              ? "목록 갱신에 실패했습니다. 기존 결과를 표시합니다."
              : ""}
        </p>
      )}
      {getTimeSaleMenusQuery.isError && !getTimeSaleMenusQuery.data ? (
        <div
          role="alert"
          className="flex items-center gap-3 text-sm text-red-600"
        >
          리뷰특가 목록을 불러오지 못했습니다.
          <Button
            variant="outline"
            onClick={() => getTimeSaleMenusQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      ) : getTimeSaleMenusQuery.isLoading ? (
        <p role="status">리뷰특가를 불러오는 중입니다.</p>
      ) : (
        <div className="overflow-x-auto">
          {/* 시술 종류와 조회수부터 마지막 열까지 헤더와 본문의 여백을 함께 줄인다. */}
          <div className="min-w-[1845px] [&_.grid>div:nth-child(5)]:px-1 [&_.grid>div:nth-child(n+7)]:px-1">
            <CommonTable<ITimeSaleMenu>
              data={getTimeSaleMenusQuery.data?.content ?? []}
              columns={columns}
              emptyMessage="조건에 맞는 리뷰특가가 없습니다."
              onClickRow={handleClickRow}
            />
          </div>
        </div>
      )}

      <CommonPagination
        currentPage={page}
        totalCount={getTimeSaleMenusQuery.data?.totalCount ?? 0}
        pageSize={size}
        onPageChange={setPage}
        onSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(DEFAULT_PAGINATION.page);
        }}
      />

      {postId && !selectedTimeSaleMenu && (
        <p role="status">
          {linked.isError
            ? "상세를 불러올 수 없습니다."
            : linked.isFetching
              ? "상세를 불러오는 중…"
              : "해당 게시물을 찾을 수 없습니다."}{" "}
          <button onClick={handleClose}>닫기</button>
        </p>
      )}
      {selectedTimeSaleMenu && (
        <TimeSaleMenuDetailModal
          key={selectedTimeSaleMenu.id}
          pendingQueue={Boolean(previous)}
          onNext={async (current, saved) => {
            const next = await nextPendingMenu(current, size, saved);
            if (next.menu) {
              if (previous) setPage(next.page);
              selectPost(next.menu.id);
            } else {
              if (previous)
                setPage(
                  Math.min(
                    page,
                    Math.max(1, Math.ceil(next.totalCount / size)),
                  ),
                );
              handleClose();
            }
          }}
          isOpen
          onClose={handleClose}
          timeSaleMenu={selectedTimeSaleMenu}
          onRefresh={() => getTimeSaleMenusQuery.refetch()}
        />
      )}
    </div>
  );
}
