"use client";

import React, { useCallback } from "react";
import { FormGroup } from "@/components/ui/form-group";
import { useDialog } from "@/components/shared/dialog/context";
import { Accordion } from "@/components/shared/accordion";
import JobPostingDetailItemTitle from "@/components/features/contents/contents-detail-modal/job-posting-detail-form/job-posting-detail-item-title";
import JobPostingDetailItemContent from "@/components/features/contents/contents-detail-modal/job-posting-detail-form/job-posting-detail-item-content";
import {
  useDeleteJobPostingMutation,
  useGetJobPostingByIdQuery,
  useGetJobPostingsByUserIdQuery,
} from "@/queries/jobPostings";
import JobPostingDeleteButtonBox from "@/components/features/contents/contents-detail-modal/job-posting-detail-form/job-posting-delete-button-box";
import { toast } from "react-toastify";

interface JobPostingDetailFormProps {
  userId?: number;
  postId?: number;
}

export default function JobPostingDetailForm({
  userId,
  postId,
}: JobPostingDetailFormProps) {
  const dialog = useDialog();

  const getJobPostingsByUserIdQuery = useGetJobPostingsByUserIdQuery(userId!, {
    enabled: Boolean(userId && !postId),
  });
  const single = useGetJobPostingByIdQuery(postId ?? 0, {
    enabled: Boolean(postId),
  });
  const deleteJobPostingMutation = useDeleteJobPostingMutation();

  const jobPostingList = getJobPostingsByUserIdQuery?.data?.content || [];

  const handleClickDeleteButton = useCallback(
    async (jobPostingId: number) => {
      try {
        const confirmed =
          await dialog.confirm("해당 구인공고를 삭제하시겠습니까?");

        if (confirmed) {
          await deleteJobPostingMutation.mutateAsync(jobPostingId);
          toast.success("구인공고를 삭제했습니다.");
          if (postId) await single.refetch();
          else await getJobPostingsByUserIdQuery.refetch();
        }
      } catch (error) {
        console.error(error);
        toast.error("잠시 후 다시 시도해주세요.");
      }
    },
    [
      dialog,
      deleteJobPostingMutation,
      postId,
      single,
      getJobPostingsByUserIdQuery,
    ],
  );

  if (postId !== undefined) {
    const item = single.data?.id === postId ? single.data : null;
    if (!item)
      return (
        <p role="status">
          {single.isFetching
            ? "불러오는 중…"
            : "해당 게시물을 찾을 수 없습니다."}
        </p>
      );
    return (
      <FormGroup>
        <JobPostingDetailItemTitle jobPosting={item} />
        <JobPostingDetailItemContent jobPosting={item} />
        <JobPostingDeleteButtonBox
          onClick={() => handleClickDeleteButton(item.id)}
        />
      </FormGroup>
    );
  }
  return (
    <FormGroup>
      <Accordion
        items={jobPostingList.map((jobPosting) => ({
          title: <JobPostingDetailItemTitle jobPosting={jobPosting} />,
          content: <JobPostingDetailItemContent jobPosting={jobPosting} />,
          rightChild: (
            <JobPostingDeleteButtonBox
              onClick={() => handleClickDeleteButton(jobPosting.id)}
            />
          ),
        }))}
      />
    </FormGroup>
  );
}
