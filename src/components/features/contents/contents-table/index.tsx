"use client";
import { detailId, useDetailParams, selectPost } from "@/lib/detail-url";

import { ColumnDef, Row } from "@tanstack/react-table";
import CommonPagination, {
  CommonPaginationProps,
} from "@/components/shared/common-pagination";
import CommonTable, {
  CommonTableProps,
} from "@/components/shared/common-table";
import { ContentsCategoryType, IContents } from "@/models/contents";
import React, { useCallback } from "react";

import AnnouncementDetailModal from "@/components/features/contents/contents-detail-modal/announcement-detail-modal";
import { DEFAULT_PAGINATION } from "@/components/shared/common-pagination/contants";
import JobPostingDetailModal from "@/components/features/contents/contents-detail-modal/job-posting-detail-modal";
import ResumeDetailModal from "@/components/features/contents/contents-detail-modal/resume-detail-modal";
import { ResumeRoleType } from "@/models/resumes";
import ThunderAnnouncementDetailModal from "@/components/features/contents/contents-detail-modal/thunder-announcement-detail-modal";
import { UserRoleType } from "@/models/users";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/date";
import { useContentsContext } from "@/components/contexts/contents-context";

interface ContentsTableProps
  extends Omit<CommonTableProps<IContents> & CommonPaginationProps, "columns"> {
  className?: string;
  onRefresh: () => void;
}

function ContentsTable({
  className,
  data,
  totalCount,
  currentPage = DEFAULT_PAGINATION.page,
  pageSize = DEFAULT_PAGINATION.size,
  onPageChange,
  onSizeChange,
  onRefresh,
  ...props
}: ContentsTableProps) {
  const params = useDetailParams();
  const postId = detailId(params, "postId");
  const authorId = detailId(params, "authorId");

  const { tabId } = useContentsContext();

  const row = data?.find((entry) => entry.id === postId);
  const userId =
    row?.userInfo?.userId ??
    (tabId === "3" ? (authorId ?? undefined) : undefined);

  const getColumnsByCategory = (
    category: ContentsCategoryType,
  ): ColumnDef<IContents>[] => {
    const baseColumns: ColumnDef<IContents>[] = [
      {
        accessorKey: "id",
        header: "No",
        cell: (info) => info.getValue(),
        size: 80,
        enableSorting: false,
      },
      {
        accessorKey: "userInfo.displayName",
        header: "닉네임",
        cell: (info) => info.getValue() || "-",
        size: 180,
        enableSorting: false,
      },
    ];

    switch (category) {
      case "0":
      case "1": {
        const columns: ColumnDef<IContents>[] = [
          ...baseColumns,
          {
            accessorKey: "userInfo.role",
            header: "작성자타입",
            cell: (info) => {
              const role = info.getValue() as UserRoleType;
              return role === 1 ? "모델" : role === 2 ? "디자이너" : "-";
            },
            size: 120,
            enableSorting: false,
          },
          {
            accessorKey: "title",
            header: "제목",
            cell: ({ row }) => {
              const post = row.original;
              const transition =
                post.isPremium === 0 && post.isDowngradedToNormal
                  ? { label: "프리미엄 → 일반", at: post.premiumDowngradedAt }
                  : post.isPremium === 1 && post.isUpgradedToPremium
                    ? { label: "일반 → 프리미엄", at: post.premiumUpgradedAt }
                    : null;
              return (
                <div
                  className={cn(
                    "quick-matching-title text-center",
                    transition &&
                      "inline-grid w-full grid-cols-1 items-center gap-1 @min-[24rem]:grid-cols-[6rem_minmax(0,1fr)_6rem]",
                  )}
                >
                  <span
                    className={cn(
                      "min-w-0 cursor-pointer whitespace-normal [overflow-wrap:anywhere] text-secondary-foreground hover:underline",
                      transition && "@min-[24rem]:col-start-2",
                    )}
                    title={post.title}
                  >
                    {post.title}
                  </span>
                  {transition && (
                    <span
                      className="justify-self-center @min-[24rem]:justify-self-end whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900"
                      title={
                        transition.at ? formatDate(transition.at) : undefined
                      }
                    >
                      {transition.label}
                    </span>
                  )}
                </div>
              );
            },
            enableSorting: false,
          },
          {
            accessorKey: "chatCount",
            header: "받은 채팅 수",
            cell: ({ row }) => row.original.chatCount ?? "-",
            size: 110,
            enableSorting: false,
          },
          {
            accessorKey: "createdAt",
            header: "작성일/시간",
            cell: (info) =>
              formatDate(info.getValue() as string, "YYYY.MM.DD / HH:mm"),
            size: 150,
            enableSorting: true,
          },
          {
            accessorKey: "deletedAt",
            header: "삭제여부",
            cell: (info) => (info.getValue() ? <span>삭제</span> : "-"),
            size: 80,
            enableSorting: false,
          },
        ];
        if (category === "0") return columns;
        return [
          ...columns,
          {
            accessorKey: "isPremium",
            header: "승인여부",
            cell: (info) => {
              const isPremium = Number(info.getValue());

              if ([1, 3].includes(isPremium)) {
                return isPremium === 1 ? (
                  "승인"
                ) : (
                  <span className={cn("text-negative")}>승인거절</span>
                );
              } else {
                return "-";
              }
            },
            size: 80,
            enableSorting: false,
          },
        ];
      }
      case "2":
        return [
          ...baseColumns,
          {
            accessorKey: "storeName",
            header: "업체명",
            cell: (info) => info.getValue() || "-",
            size: 180,
            enableSorting: false,
          },
          {
            accessorKey: "postingTitle",
            header: "제목",
            cell: (info) => (
              <span
                className={cn(
                  "cursor-pointer text-secondary-foreground hover:underline",
                )}
              >
                {(info.getValue() as string) || "-"}
              </span>
            ),
            enableSorting: false,
          },
          {
            accessorKey: "createdAt",
            header: "작성일/시간",
            cell: (info) =>
              formatDate(info.getValue() as string, "YYYY.MM.DD / HH:mm") ||
              "-",
            size: 150,
            enableSorting: true,
          },
          {
            accessorKey: "deletedAt",
            header: "삭제여부",
            cell: (info) => (info.getValue() ? <span>삭제</span> : "-"),
            size: 80,
            enableSorting: false,
          },
        ];
      case "3":
        return [
          ...baseColumns,
          {
            accessorKey: "appliedRole",
            header: "구직타입",
            cell: (info) => {
              return (info.getValue() as ResumeRoleType) || "-";
            },
            size: 120,
            enableSorting: false,
          },
          {
            accessorKey: "shortDescription",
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
            accessorKey: "createdAt",
            header: "작성일/시간",
            cell: (info) =>
              formatDate(info.getValue() as string, "YYYY.MM.DD / HH:mm"),
            size: 150,
            enableSorting: true,
          },
          {
            accessorKey: "deletedAt",
            header: "삭제여부",
            cell: (info) => (info.getValue() ? <span>삭제</span> : "-"),
            size: 80,
            enableSorting: false,
          },
        ];
      case "4":
        return [
          ...baseColumns,
          {
            accessorKey: "announcementCategory",
            header: "모집타입",
            cell: (info) => {
              return info.getValue() || "-";
            },
            size: 120,
            enableSorting: false,
          },
          {
            accessorKey: "priceType",
            header: "비용타입",
            cell: (info) => {
              return info.getValue() || "-";
            },
            size: 120,
            enableSorting: false,
          },
          {
            accessorKey: "announcementTitle",
            header: "제목",
            cell: (info) => (
              <span
                className={cn(
                  "cursor-pointer text-secondary-foreground hover:underline",
                )}
              >
                {(info.getValue() as string) || "-"}
              </span>
            ),
            enableSorting: false,
          },
          {
            accessorKey: "createdAt",
            header: "작성일/시간",
            cell: (info) =>
              formatDate(info.getValue() as string, "YYYY.MM.DD / HH:mm"),
            size: 150,
            enableSorting: true,
          },
        ];
      default:
        return baseColumns;
    }
  };

  const columns = getColumnsByCategory(tabId as ContentsCategoryType);

  const handleClickRow = useCallback((row: Row<IContents>) => {
    selectPost(row.original.id, row.original.userInfo?.userId);
  }, []);

  return (
    <div
      className={cn(
        "contents-table-wrapper [&_div:has(>.quick-matching-title)]:@container [&_div:has(>.quick-matching-title)]:w-full",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          (tabId === "0" || tabId === "1") &&
            "overflow-x-auto [&>div]:min-w-[54rem]",
        )}
      >
        <CommonTable<IContents>
          data={data || []}
          columns={columns}
          onClickRow={handleClickRow}
        />
      </div>
      <CommonPagination
        currentPage={currentPage || 1}
        pageSize={pageSize}
        minimumPageCount={10}
        totalCount={totalCount ?? 0}
        onPageChange={onPageChange}
        onSizeChange={onSizeChange}
      />
      {postId !== null && (
        <>
          {(tabId === "0" || tabId === "1") && (
            <ThunderAnnouncementDetailModal
              isOpen
              onClose={() => selectPost(null)}
              postId={postId}
              userId={userId}
              categoryId={row ? (row.isPremium === 0 ? "0" : "1") : tabId}
              onRefresh={onRefresh}
            />
          )}
          {tabId === "2" && (
            <JobPostingDetailModal
              isOpen
              onClose={() => selectPost(null)}
              postId={postId}
              userId={userId}
              categoryId={tabId as ContentsCategoryType}
              onRefresh={onRefresh}
            />
          )}
          {tabId === "3" && (
            <ResumeDetailModal
              isOpen
              onClose={() => selectPost(null)}
              postId={postId}
              userId={userId}
              categoryId={tabId as ContentsCategoryType}
              onRefresh={onRefresh}
            />
          )}
          {tabId === "4" && (
            <AnnouncementDetailModal
              isOpen
              onClose={() => selectPost(null)}
              postId={postId}
              userId={userId}
              categoryId={tabId as ContentsCategoryType}
              onRefresh={onRefresh}
            />
          )}
        </>
      )}
    </div>
  );
}

export default ContentsTable;
