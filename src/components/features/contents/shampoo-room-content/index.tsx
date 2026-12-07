"use client";
import { detailId, useDetailParams, selectPost } from "@/lib/detail-url";

import useContentSearchInput from "../hooks/useContentSearchInput";

import React, { useCallback, useState } from "react";
import { ColumnDef, Row } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/date";
import CommonPagination from "@/components/shared/common-pagination";
import CommonTable from "@/components/shared/common-table";
import { useGetShampooRoomByIdQuery } from "@/queries/shampooRooms";
import { useGetShampooRoomsQuery } from "@/queries/shampooRooms";
import { IShampooRoom, ShampooRoomCategory } from "@/models/shampooRooms";
import ShampooRoomDetailModal from "@/components/features/contents/contents-detail-modal/shampoo-room-detail-modal";
import {
  SearchForm,
  SearchFormInput,
  SearchFormSelectBox,
} from "@/components/shared/search-form";
import { GetShampooRoomsRequest } from "@/apis/shampooRooms";
import useContentsCursorPagination from "@/components/features/contents/hooks/useContentsCursorPagination";

type ShampooRoomSearchParams = {
  category: string;
  searchType: "USER_ID";
};

const CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "ALL", label: "전체" },
  { value: "FREE", label: "자유" },
  { value: "EDUCATION", label: "교육" },
  { value: "PRODUCT", label: "제품" },
  { value: "MARKET", label: "마켓" },
];

const COLUMNS: ColumnDef<IShampooRoom>[] = [
  {
    accessorKey: "id",
    header: "No",
    cell: (info) => info.getValue(),
    size: 80,
    enableSorting: false,
  },
  {
    accessorKey: "user.name",
    header: "작성자",
    cell: (info) => info.getValue() || "-",
    size: 150,
    enableSorting: false,
  },
  {
    accessorKey: "category",
    header: "카테고리",
    cell: (info) => info.getValue() || "-",
    size: 120,
    enableSorting: false,
  },
  {
    accessorKey: "title",
    header: "제목",
    cell: (info) => (
      <span
        className={cn(
          "cursor-pointer text-secondary-foreground hover:underline",
        )}
      >
        {info.getValue() as string}
      </span>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "viewCount",
    header: "조회수",
    cell: (info) => info.getValue(),
    size: 80,
    enableSorting: false,
  },
  {
    accessorKey: "commentCount",
    header: "댓글",
    cell: (info) => info.getValue(),
    size: 80,
    enableSorting: false,
  },
  {
    accessorKey: "createdAt",
    header: "작성일/시간",
    cell: (info) => formatDate(info.getValue() as string, "YYYY.MM.DD / HH:mm"),
    size: 160,
    enableSorting: true,
  },
];

interface ShampooRoomContentProps {
  className?: string;
}

export default function ShampooRoomContent({
  className,
}: ShampooRoomContentProps) {
  const postId = detailId(useDetailParams(), "postId");
  const [userId, setUserId] = useState("");
  const [submittedUserId, setSubmittedUserId] = useState("");
  const searchInputProps = useContentSearchInput("USER_ID", userId);
  const [category, setCategory] = useState<string>("ALL");
  const [searchCategory, setSearchCategory] = useState<string>("ALL");

  const buildShampooRoomsRequest = useCallback(
    (cursor: string | undefined, pageSize: number): GetShampooRoomsRequest => ({
      userId: submittedUserId ? Number(submittedUserId) : undefined,
      __nextCursor: cursor,
      __limit: pageSize,
      category:
        searchCategory === "ALL"
          ? undefined
          : (searchCategory as ShampooRoomCategory),
    }),
    [searchCategory, submittedUserId],
  );

  const {
    currentCursor,
    currentPage,
    pageSize,
    resetPagination,
    handlePageChange,
    handleSizeChange,
    canChangePage,
    getReachableTotalCount,
  } = useContentsCursorPagination();

  const getShampooRoomsQuery = useGetShampooRoomsQuery(
    buildShampooRoomsRequest(currentCursor, pageSize),
  );

  const dataList = getShampooRoomsQuery.data?.dataList ?? [];
  const nextCursor = getShampooRoomsQuery.data?.__nextCursor ?? null;

  const handleSearch = useCallback(() => {
    setSearchCategory(category);
    setSubmittedUserId(userId);
    resetPagination();
  }, [category, userId, resetPagination]);

  const handleReset = useCallback(() => {
    setUserId("");
    setSubmittedUserId("");
    setCategory("ALL");
    setSearchCategory("ALL");
    resetPagination();
  }, [resetPagination]);

  const listed = dataList?.find((row) => row.id === postId);
  const linked = useGetShampooRoomByIdQuery(postId ?? 0, {
    enabled: Boolean(postId && !listed),
  });
  const selectedShampooRoom = listed ?? linked.data;

  const handleClickRow = useCallback((row: Row<IShampooRoom>) => {
    selectPost(row.original.id);
  }, []);

  const handleClose = useCallback(() => {
    selectPost(null);
  }, []);

  return (
    <div className={cn("shampoo-room-content flex flex-col gap-4", className)}>
      <SearchForm onSubmit={handleSearch} onRefresh={handleReset}>
        <SearchFormSelectBox<ShampooRoomSearchParams>
          name="category"
          className={cn("w-[130px]")}
          value={category}
          onChange={({ value }) => setCategory(value)}
          options={CATEGORY_OPTIONS}
          title="카테고리"
        />
        <SearchFormSelectBox<ShampooRoomSearchParams>
          name="searchType"
          className="w-[114px]"
          value="USER_ID"
          options={[{ value: "USER_ID", label: "userId" }]}
          onChange={() => {}}
        />
        <SearchFormInput
          name="searchKeyword"
          className="w-[165px]"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          {...searchInputProps}
        />
      </SearchForm>

      <CommonTable<IShampooRoom>
        data={dataList}
        columns={COLUMNS}
        onClickRow={handleClickRow}
      />

      <CommonPagination
        currentPage={currentPage}
        pageSize={pageSize}
        minimumPageCount={10}
        canChangePage={(page) => canChangePage(page, nextCursor)}
        totalCount={getReachableTotalCount(getShampooRoomsQuery.data)}
        onPageChange={(page) => {
          handlePageChange(page, nextCursor);
        }}
        onSizeChange={handleSizeChange}
      />

      {postId && !selectedShampooRoom && (
        <p role="status">
          {linked.isError
            ? "상세를 불러올 수 없습니다."
            : linked.isFetching
              ? "상세를 불러오는 중…"
              : "해당 게시물을 찾을 수 없습니다."}{" "}
          <button onClick={handleClose}>닫기</button>
        </p>
      )}
      {selectedShampooRoom && (
        <ShampooRoomDetailModal
          key={postId}
          isOpen
          onClose={handleClose}
          shampooRoom={selectedShampooRoom}
          onRefresh={() => getShampooRoomsQuery.refetch()}
        />
      )}
    </div>
  );
}
