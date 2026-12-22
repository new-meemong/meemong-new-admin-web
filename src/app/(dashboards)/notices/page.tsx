"use client";
import { useEffect, useState } from "react";
import { Filters, statuses } from "@/apis/notices";
import { Target, targets } from "@/apis/app-content";
import { useNotice, useNotices } from "@/queries/notices";
import { NoticeEditor, koreaTime } from "@/components/features/notices/editor";
import { useIsMutating } from "@tanstack/react-query";
import CommonPagination from "@/components/shared/common-pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";

export default function NoticesPage() {
  const [filters, setFilters] = useState<Filters>({ page: 1, size: 15 });
  const [keyword, setKeyword] = useState("");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const detail = useNotice(typeof editing === "number" ? editing : null);
  const list = useNotices(filters);
  const saving = useIsMutating({ mutationKey: ["saveNotice"] }) > 0;
  const count = list.data?.dataCount;
  const { page, size } = filters;
  useEffect(() => {
    if (count === undefined) return;
    const last = Math.max(1, Math.ceil(count / size));
    if (page > last) setFilters((old) => ({ ...old, page: last }));
  }, [count, page, size]);
  const filter = (patch: Partial<Filters>) =>
    setFilters({ ...filters, ...patch, page: 1 });
  const close = () => setEditing(null);
  const uploading = useIsMutating({ mutationKey: ["uploadContentImage"] }) > 0;
  return (
    <main className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">공지 관리</h1>
        <Button disabled={saving} onClick={() => setEditing("new")}>
          공지 등록
        </Button>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          filter({ keyword: keyword.trim() || undefined });
        }}
      >
        <select
          className="rounded-md border px-3"
          aria-label="대상"
          value={filters.target ?? ""}
          onChange={(e) =>
            filter({
              target: (e.target.value || undefined) as Target | undefined,
            })
          }
        >
          <option value="">대상 필터 없음</option>
          {Object.entries(targets).map(([key, label]) => (
            <option key={key} value={key}>
              {label} 대상
            </option>
          ))}
        </select>
        <select
          className="rounded-md border px-3"
          aria-label="노출"
          value={filters.status ?? ""}
          onChange={(e) =>
            filter({
              status: (e.target.value || undefined) as Filters["status"],
            })
          }
        >
          <option value="">전체 상태</option>
          {Object.entries(statuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <Input
          className="max-w-sm"
          placeholder="공지 제목 검색"
          maxLength={255}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Button>검색</Button>
      </form>

      {list.isError ? (
        <div role="alert">
          {list.error.message}{" "}
          <Button onClick={() => list.refetch()}>목록 다시 시도</Button>
        </div>
      ) : list.isPending ? (
        <p>불러오는 중…</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                {[
                  "제목",
                  "대상",
                  "상태",
                  "게시 일시 (한국 시간)",
                  "고정 종료 (한국 시간)",
                  "읽은 사용자",
                  "관리",
                ].map((label) => (
                  <TableHead key={label}>{label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.dataList.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-md whitespace-normal break-words">
                    {row.isPinned && (
                      <span className="mr-2 rounded bg-blue-50 px-2 py-1 text-xs text-blue-700">
                        고정
                      </span>
                    )}
                    {row.title}
                  </TableCell>
                  <TableCell>{targets[row.target]}</TableCell>
                  <TableCell>{statuses[row.status]}</TableCell>
                  <TableCell>
                    {koreaTime(row.publishedAt).replace("T", " ")}
                  </TableCell>
                  <TableCell>
                    {row.isPinned
                      ? row.pinEndAt
                        ? koreaTime(row.pinEndAt).replace("T", " ")
                        : "직접 해제"
                      : "—"}
                  </TableCell>
                  <TableCell>{row.readUserCount.toLocaleString()}명</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => setEditing(row.id)}
                    >
                      상세·수정
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!count && <p className="text-center">표시할 공지가 없습니다.</p>}
          <CommonPagination
            currentPage={page}
            pageSize={size}
            totalCount={list.data.dataCount}
            onPageChange={(page) => setFilters({ ...filters, page })}
            onSizeChange={(size) => filter({ size })}
          />
        </>
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !saving && !uploading) close();
        }}
      >
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-5xl"
          onInteractOutside={(event) => event.preventDefault()}
          aria-describedby={undefined}
        >
          <DialogTitle>
            {editing === "new" ? "공지 등록" : "공지 수정"}
          </DialogTitle>
          {editing === "new" ? (
            <NoticeEditor key="new" close={close} />
          ) : detail.isError ? (
            <div role="alert">
              {detail.error.message}{" "}
              <Button onClick={() => detail.refetch()}>다시 시도</Button>
            </div>
          ) : detail.data ? (
            <NoticeEditor key={editing} original={detail.data} close={close} />
          ) : (
            <p>불러오는 중…</p>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
