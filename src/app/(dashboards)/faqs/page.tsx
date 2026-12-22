"use client";
import { useEffect, useState } from "react";
import { faqs, Filters, Row, Target, targets } from "@/apis/faqs";
import { useFaqChange, useFaqDetail, useFaqList } from "@/queries/faqs";
import { Editor } from "@/components/features/faqs/editor";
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

export default function FaqPage() {
  const [filters, setFilters] = useState<Filters>({ page: 1, size: 15 });
  const [keyword, setKeyword] = useState("");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const detail = useFaqDetail(typeof editing === "number" ? editing : null);
  const list = useFaqList(filters);
  const change = useFaqChange();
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
  const busy = change.isPending || list.isFetching;
  return (
    <main className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">앱 FAQ</h1>
        <Button disabled={busy} onClick={() => setEditing("new")}>
          질문 추가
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
          value={String(filters.isHidden ?? "")}
          onChange={(e) =>
            filter({
              isHidden:
                e.target.value === "" ? undefined : e.target.value === "true",
            })
          }
        >
          <option value="">전체 노출 상태</option>
          <option value="false">보임</option>
          <option value="true">숨김</option>
        </select>
        <Input
          className="max-w-sm"
          placeholder="질문 검색"
          maxLength={255}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Button>검색</Button>
      </form>
      {change.error && <p role="alert">{change.error.message}</p>}
      {list.isError ? (
        <Button onClick={() => list.refetch()}>목록 다시 시도</Button>
      ) : list.isPending ? (
        <p>불러오는 중…</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                {["전체 순서", "질문", "대상", "노출", "관리"].map((label) => (
                  <TableHead key={label}>{label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.dataList.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Position
                      row={row}
                      busy={busy}
                      move={(position) =>
                        change.mutate(() => faqs.reorder(row, position))
                      }
                    />
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal break-words">
                    {row.question}
                  </TableCell>
                  <TableCell>{targets[row.target]}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        change.mutate(() => faqs.hide(row.id, !row.isHidden))
                      }
                    >
                      {row.isHidden ? "숨김" : "보임"}
                    </Button>
                  </TableCell>
                  <TableCell className="space-x-2">
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => setEditing(row.id)}
                    >
                      수정
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        if (confirm("이 질문을 삭제할까요?"))
                          change.mutate(() => faqs.remove(row.id));
                      }}
                    >
                      삭제
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!count && (
            <p className="text-center">
              {filters.keyword ||
              filters.target ||
              filters.isHidden !== undefined
                ? "조건에 맞는 질문이 없습니다."
                : "등록된 질문이 없습니다."}
            </p>
          )}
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
          if (!open) close();
        }}
      >
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-5xl"
          aria-describedby={undefined}
        >
          <DialogTitle>
            {editing === "new" ? "질문 추가" : "질문 수정"}
          </DialogTitle>
          {editing === "new" ? (
            <Editor key="new" close={close} />
          ) : detail.isError ? (
            <Button onClick={() => detail.refetch()}>다시 시도</Button>
          ) : detail.data ? (
            <Editor key={editing} original={detail.data} close={close} />
          ) : (
            <p>불러오는 중…</p>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

function Position({
  row,
  busy,
  move,
}: {
  row: Row;
  busy: boolean;
  move: (position: number) => void;
}) {
  return (
    <form
      key={row.displayOrder}
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const position = Number(new FormData(e.currentTarget).get("position"));
        if (!busy && position !== row.displayOrder) move(position);
      }}
    >
      <Input
        type="number"
        name="position"
        aria-label="전체 순서"
        required
        min={1}
        defaultValue={row.displayOrder}
        disabled={busy}
        className="w-20"
      />
      <Button disabled={busy} size="sm" variant="outline">
        이동
      </Button>
    </form>
  );
}
