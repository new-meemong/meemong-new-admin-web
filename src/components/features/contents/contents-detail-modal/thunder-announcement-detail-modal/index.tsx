"use client";

import { ContentsCategoryType } from "@/models/contents";

import { CONTENTS_CATEGORY_MAP } from "@/constants/contents";
import { ChevronRight } from "lucide-react";
import ContentsDetailUserForm from "@/components/features/contents/contents-detail-modal/contents-detail-user-form";
import { FormProvider } from "react-hook-form";
import { Modal } from "@/components/shared/modal";
import { ModalBody } from "@/components/shared/modal/modal-body";
import { ModalHeader } from "@/components/shared/modal/modal-header";
import React from "react";
import ThunderAnnouncementForm from "@/components/features/contents/contents-detail-modal/thunder-announcement-form";
import { cn } from "@/lib/utils";
import { useGetUserDetailQuery } from "@/queries/users";
import { useThunderAnnouncementForm } from "@/components/features/contents/contents-detail-modal/thunder-announcement-form/useThunderAnnouncementForm";

interface ThunderAnnouncementDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  userId?: number;
  categoryId: ContentsCategoryType;
  onRefresh: () => void;
}

export default function ThunderAnnouncementDetailModal({
  isOpen,
  onClose,
  postId,
  userId,
  categoryId: listCategory,
  onRefresh,
}: ThunderAnnouncementDetailModalProps) {
  const getUserDetailQuery = useGetUserDetailQuery(userId);
  const { form, getThunderAnnouncementByIdQuery: detail } =
    useThunderAnnouncementForm(postId);
  // 오래된 링크의 탭과 현재 승인 상태가 다를 수 있어 작업 버튼은 조회 결과를 따른다.
  const categoryId = detail.data
    ? Number(detail.data.isPremium) === 0
      ? "0"
      : "1"
    : listCategory;

  return (
    <Modal
      isOpen={isOpen}
      size="lg"
      closable={true}
      onClose={onClose}
      onClickOutside={onClose}
    >
      <ModalHeader>
        콘텐츠 관리 <ChevronRight /> {CONTENTS_CATEGORY_MAP[categoryId]}{" "}
        <ChevronRight /> 상세페이지
      </ModalHeader>
      <ModalBody className={cn("overflow-hidden flex flex-col")}>
        {detail.data && !detail.isError ? (
          <FormProvider {...form}>
            <div className={cn("w-full flex flex-col gap-6 flex-1 min-h-0")}>
              <div className={cn("w-full flex flex-row gap-6 flex-1 min-h-0")}>
                <div
                  className={cn("w-[28%] flex-shrink-0 flex flex-col gap-4")}
                >
                  <h3 className={cn("typo-title-2-semibold text-foreground")}>
                    유저 정보
                  </h3>
                  {userId ? (
                    <ContentsDetailUserForm
                      formData={getUserDetailQuery.data!}
                    />
                  ) : (
                    <p>작성자 정보가 없습니다.</p>
                  )}
                </div>
                <div
                  className={cn(
                    "flex-1 flex flex-col gap-4 overflow-y-auto min-h-0",
                  )}
                >
                  <h3
                    className={cn(
                      "typo-title-2-semibold text-foreground flex-shrink-0",
                    )}
                  >
                    {categoryId === "0"
                      ? "빠른매칭 일반공고 상세"
                      : categoryId === "1"
                        ? "빠른매칭 프리미엄공고 상세"
                        : "빠른공고 상세"}
                  </h3>
                  <ThunderAnnouncementForm
                    contentsId={postId}
                    categoryId={categoryId}
                    onRefresh={onRefresh}
                    onClose={onClose}
                    layout="center"
                  />
                </div>
                <div
                  className={cn(
                    "flex-1 flex flex-col gap-4 pr-6 overflow-y-auto min-h-0",
                  )}
                >
                  <h3
                    className={cn(
                      "typo-title-2-semibold text-foreground flex-shrink-0",
                    )}
                  >
                    본문내용
                  </h3>
                  <ThunderAnnouncementForm
                    contentsId={postId}
                    categoryId={categoryId}
                    onRefresh={onRefresh}
                    onClose={onClose}
                    layout="right"
                  />
                </div>
              </div>
              <div
                className={cn(
                  "w-full border-t border-border pt-[10px] pb-[10px] flex-shrink-0",
                )}
              >
                <ThunderAnnouncementForm
                  contentsId={postId}
                  categoryId={categoryId}
                  onRefresh={onRefresh}
                  onClose={onClose}
                  layout="buttons"
                />
              </div>
            </div>
          </FormProvider>
        ) : (
          <p role="status">
            {detail.isPending
              ? "공고를 불러오는 중…"
              : "공고를 불러올 수 없습니다."}
          </p>
        )}
      </ModalBody>
    </Modal>
  );
}
