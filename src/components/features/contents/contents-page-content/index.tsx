"use client";
import { getContentSearchQuery } from "../hooks/useContentSearchInput";

import ContentsSearchForm, {
  IContentsSearchParams,
} from "@/components/features/contents/contents-search-form";
import React, { useCallback, useEffect, useMemo, useRef } from "react";

import ContentsTable from "@/components/features/contents/contents-table";
import { DEFAULT_PAGINATION } from "@/components/shared/common-pagination/contants";
import V3HairConsultationContent from "@/components/features/contents/v3-hair-consultation-content";
import HairConsultationContent from "@/components/features/contents/hair-consultation-content";
import { IContents } from "@/models/contents";
import { JobPostingRoleType } from "@/models/jobPostings";
import { ResumeRoleType } from "@/models/resumes";
import ShampooRoomContent from "@/components/features/contents/shampoo-room-content";
import TimeSaleMenuContent from "@/components/features/contents/time-sale-menu-content";
import { ThunderAnnouncementType } from "@/models/thunderAnnouncements";
import { UserRoleType } from "@/models/users";
import { cn } from "@/lib/utils";
import { useContentsContext } from "@/components/contexts/contents-context";
import { useGetBeautyApplicationsQuery } from "@/queries/beautyApplications";
import { useGetJobPostingsQuery } from "@/queries/jobPostings";
import { useGetResumeListQuery } from "@/queries/resumes";
import { useGetThunderAnnouncementsQuery } from "@/queries/thunderAnnouncements";
import useSearchMethods from "@/components/shared/search-form/useSearchMethods";

interface ContentsPageContentProps {
  className?: string;
}

function ContentsPageContent({ className }: ContentsPageContentProps) {
  const { tabId } = useContentsContext();
  const isFirstRenderRef = useRef(true);

  const DEFAULT_SEARCH_PARAMS: IContentsSearchParams = {
    tabId,
    role: "ALL",
    jobPostingRole: "ALL",
    resumeRole: "ALL",
    approveType: "ALL",
    storeName: "",
    jobCategory: "ALL",
    announcementCategory: "ALL",
    priceType: "ALL",
    searchType: "NAME",
    searchKeyword: "",
    ...DEFAULT_PAGINATION,
  };

  const methods = useSearchMethods<IContentsSearchParams>({
    defaultParams: DEFAULT_SEARCH_PARAMS,
  });

  const thunderAnnouncementType: string | undefined = useMemo(() => {
    if (tabId === "1") {
      const approveType = methods.params.approveType;

      return approveType === "ALL" ? "PREMIUM" : approveType;
    } else {
      return "NORMAL";
    }
  }, [methods.params.approveType, tabId]);

  const getThunderAnnouncementsQuery = useGetThunderAnnouncementsQuery(
    {
      ...getContentSearchQuery(
        methods.searchParams.searchType,
        methods.searchParams.searchKeyword,
      ),
      role:
        methods.params.role === "ALL"
          ? undefined
          : (Number(methods.params.role) as UserRoleType),
      type: thunderAnnouncementType as ThunderAnnouncementType,
      page: methods.params.page,
      size: methods.params.size,
    },
    {
      enabled: false,
    },
  );

  const getJobPostingsQuery = useGetJobPostingsQuery(
    {
      ...getContentSearchQuery(
        methods.searchParams.searchType,
        methods.searchParams.searchKeyword,
      ),
      storeName: methods.params.storeName,
      role:
        methods.params.jobPostingRole === "ALL"
          ? undefined
          : (methods.params.jobPostingRole as JobPostingRoleType),
      page: methods.params.page,
      size: methods.params.size,
    },
    {
      enabled: false,
    },
  );

  const getResumesQuery = useGetResumeListQuery(
    {
      ...getContentSearchQuery(
        methods.searchParams.searchType,
        methods.searchParams.searchKeyword,
      ),
      role:
        methods.params.resumeRole === "ALL"
          ? undefined
          : (methods.params.resumeRole as ResumeRoleType),
      page: methods.params.page,
      size: methods.params.size,
    },
    {
      enabled: false,
    },
  );

  const getAnnouncementsQuery = useGetBeautyApplicationsQuery(
    {
      ...getContentSearchQuery(
        methods.searchParams.searchType,
        methods.searchParams.searchKeyword,
      ),
      category:
        methods.params.announcementCategory === "ALL"
          ? undefined
          : methods.params.announcementCategory,
      priceType:
        methods.params.priceType === "ALL"
          ? undefined
          : methods.params.priceType,
      page: methods.params.page,
      size: methods.params.size,
    },
    {
      enabled: false,
    },
  );

  const parseContentsData = useCallback((data: unknown[]): IContents[] => {
    if (!data) {
      return [];
    }

    return data.map((item) => {
      const contentsItem = item as IContents;

      return {
        id: contentsItem?.id,
        userInfo: contentsItem?.userInfo,
        title: contentsItem?.title,
        postingTitle: contentsItem?.postingTitle,
        shortDescription: contentsItem?.shortDescription,
        appliedRole: contentsItem?.appliedRole,
        jobPostingRole: contentsItem?.jobPostingRole,
        isPremium: contentsItem?.isPremium,
        chatCount: contentsItem.chatCount,
        isUpgradedToPremium: contentsItem.isUpgradedToPremium,
        premiumUpgradedAt: contentsItem.premiumUpgradedAt,
        isDowngradedToNormal: contentsItem.isDowngradedToNormal,
        premiumDowngradedAt: contentsItem.premiumDowngradedAt,
        storeName: contentsItem?.storeName,
        announcementCategory: contentsItem?.category,
        announcementTitle: contentsItem?.description,
        priceType: contentsItem?.priceType,
        createdAt: contentsItem?.createdAt,
        deletedAt: contentsItem?.deletedAt,
      };
    }) as IContents[];
  }, []);

  // === 공통 반환 데이터 추출 ===
  const contentsData: {
    data: IContents[];
    totalCount: number;
    isLoading: boolean;
    refetch: () => void;
  } = useMemo(() => {
    if (tabId === "0" || tabId === "1") {
      return {
        data:
          parseContentsData(getThunderAnnouncementsQuery.data?.content || []) ??
          [],
        totalCount: getThunderAnnouncementsQuery.data?.totalCount ?? 0,
        isLoading: getThunderAnnouncementsQuery.isLoading,
        refetch: getThunderAnnouncementsQuery.refetch,
      };
    } else if (tabId === "2") {
      return {
        data: parseContentsData(getJobPostingsQuery.data?.content || []) ?? [],
        totalCount: getJobPostingsQuery.data?.totalCount ?? 0,
        isLoading: getJobPostingsQuery.isLoading,
        refetch: getJobPostingsQuery.refetch,
      };
    } else if (tabId === "3") {
      return {
        data: parseContentsData(getResumesQuery.data?.content || []) ?? [],
        totalCount: getResumesQuery.data?.totalCount ?? 0,
        isLoading: getResumesQuery.isLoading,
        refetch: getResumesQuery.refetch,
      };
    } else if (tabId === "4") {
      return {
        data:
          parseContentsData(getAnnouncementsQuery.data?.content || []) ?? [],
        totalCount: getAnnouncementsQuery.data?.totalCount ?? 0,
        isLoading: getAnnouncementsQuery.isLoading,
        refetch: getAnnouncementsQuery.refetch,
      };
    }

    return {
      data: [] as IContents[],
      totalCount: 0,
      isLoading: false,
      refetch: () => {},
    };
  }, [
    tabId,
    getThunderAnnouncementsQuery.data,
    getThunderAnnouncementsQuery.isLoading,
    getJobPostingsQuery.data,
    getJobPostingsQuery.isLoading,
    getResumesQuery.data,
    getResumesQuery.isLoading,
    getAnnouncementsQuery.data,
    getAnnouncementsQuery.isLoading,
  ]);

  useEffect(() => {
    const { size } = methods.params;

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;

      return;
    }

    methods.setParams({
      ...DEFAULT_SEARCH_PARAMS,
      size,
      tabId,
      page: 1,
    });
    methods.setSearchParams({
      ...DEFAULT_SEARCH_PARAMS,
      size,
      tabId,
      page: 1,
    });
  }, [tabId]);

  useEffect(() => {
    // 최초 렌더 이후부터만 refetch 작동
    if (!isFirstRenderRef.current) {
      contentsData.refetch();
    }
  }, [methods.searchParams]);

  if (tabId === "5") {
    return <ShampooRoomContent className={className} />;
  }

  if (tabId === "6") {
    return <HairConsultationContent className={className} />;
  }

  if (tabId === "8") {
    return <V3HairConsultationContent className={className} />;
  }

  if (tabId === "7") {
    return <TimeSaleMenuContent className={className} />;
  }

  return (
    <div className={cn("contents-page-content", className)}>
      <ContentsSearchForm
        methods={methods}
        onSubmit={() => {
          methods.handleSubmit();
          methods.setSearchParams({ ...methods.params, page: 1 });
        }}
        onRefresh={() => {
          methods.handleReset();
        }}
      />
      <ContentsTable
        data={contentsData.data ?? []}
        totalCount={contentsData.totalCount ?? 0}
        currentPage={methods.params.page}
        pageSize={methods.params.size}
        onPageChange={(page) => {
          methods.handleChangePage(page);
        }}
        onSizeChange={(size) => {
          methods.handleChangeSize(size);
        }}
        onRefresh={() => {
          if (tabId === "0" || tabId === "1") {
            getThunderAnnouncementsQuery.refetch();
          } else if (tabId === "2") {
            getJobPostingsQuery.refetch();
          } else if (tabId === "3") {
            getResumesQuery.refetch();
          } else if (tabId === "4") {
            getAnnouncementsQuery.refetch();
          }
        }}
      />
    </div>
  );
}

export default ContentsPageContent;
