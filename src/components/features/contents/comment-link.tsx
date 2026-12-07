"use client";
import { useEffect } from "react";
import { detailId, updateDetail, useDetailParams } from "@/lib/detail-url";

export function hasComment(
  rows: { id: number; replies?: { id: number }[] }[] | undefined,
  id: number,
) {
  return rows?.some(
    (row) => row.id === id || row.replies?.some((reply) => reply.id === id),
  );
}
export function CommentLink({ id }: { id: number }) {
  const params = useDetailParams();
  const selected = detailId(params, "commentId") === id;
  useEffect(() => {
    if (selected)
      document
        .getElementById(`comment-${id}`)
        ?.scrollIntoView?.({ block: "center" });
  }, [id, selected]);
  params.set("commentId", String(id));
  return (
    <a
      href={`?${params}`}
      aria-label={`댓글 ${id} 바로가기`}
      className={
        selected
          ? "rounded bg-yellow-200 px-1"
          : "text-muted-foreground underline"
      }
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        updateDetail({ commentId: id });
      }}
    >
      #{id}
    </a>
  );
}
