"use client";

import { useState } from "react";
import type { NoShowParams } from "@/apis/user";
import { useNoShowRecipients } from "@/queries/users";
import {
  DashboardPageLayout,
  DashboardPageLayoutBody,
  DashboardPageLayoutHeader,
} from "@/components/layouts/dashboard-page-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { USER_TYPE_MAP } from "@/constants/users";

const dateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default function NoShowRecipientsPage() {
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [params, setParams] = useState<NoShowParams>({ page: 1, size: 20 });
  const { data, isPending, isError, refetch } = useNoShowRecipients(params);

  function search(value: string) {
    const phone = value.replace(/[ -]/g, "");
    if (value.trim() && !/^\+?\d{7,15}$/.test(phone)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (params.page === 1 && params.phone === (phone || undefined)) {
      void refetch();
    } else {
      setParams({ page: 1, size: params.size, phone: phone || undefined });
    }
  }

  return (
    <DashboardPageLayout className="min-w-0">
      <DashboardPageLayoutHeader title="노쇼 후기" />
      <DashboardPageLayoutBody>
        <form
          className="mb-4 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search(draft);
          }}
        >
          <Input
            aria-label="전화번호"
            type="tel"
            placeholder="전화번호 전체 입력"
            aria-invalid={invalid}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setInvalid(false);
            }}
          />
          <Button type="submit">검색</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft("");
              search("");
            }}
          >
            초기화
          </Button>
          <select
            className="ml-auto h-9 rounded-md border px-2"
            aria-label="페이지당 표시 개수"
            value={params.size}
            onChange={(e) =>
              setParams({ ...params, page: 1, size: Number(e.target.value) })
            }
          >
            {[10, 20, 30, 50].map((size) => (
              <option key={size} value={size}>
                {size}개씩 보기
              </option>
            ))}
          </select>
        </form>
        {invalid && (
          <p role="alert" className="mb-3 text-negative">
            국가번호의 +를 제외하고 숫자 7~15자리로 입력해 주세요.
          </p>
        )}
        {isError ? (
          <div role="alert">
            목록을 불러오지 못했습니다.{" "}
            <Button variant="outline" onClick={() => void refetch()}>
              다시 시도
            </Button>
          </div>
        ) : (
          <Table className="[&_th]:text-left [&_td]:text-left [&_td]:py-3">
            <TableHeader>
              <TableRow variant="head">
                {[
                  "계정 / ID",
                  "역할",
                  "전화번호",
                  "노쇼",
                  "최근 후기",
                  "가입 / 탈퇴",
                ].map((label) => (
                  <TableHead key={label}>{label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.dataList.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="max-w-48 whitespace-normal break-all">
                      {row.displayName || "-"}
                    </div>
                    <div className="text-xs text-slate-500">ID {row.id}</div>
                  </TableCell>
                  <TableCell>{USER_TYPE_MAP[row.role] ?? "-"}</TableCell>
                  <TableCell>
                    {row.phone || "-"}
                    <div className="text-xs text-slate-500">
                      {row.loginType}
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold text-negative">
                    {row.noShowCount}건
                  </TableCell>
                  <TableCell>
                    {dateTime.format(new Date(row.lastNoShowReviewAt))}
                  </TableCell>
                  <TableCell>
                    {dateTime.format(new Date(row.joinedAt))}
                    <div className="text-xs text-slate-500">
                      {row.withdrawnAt
                        ? "탈퇴 " + dateTime.format(new Date(row.withdrawnAt))
                        : "가입 중"}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!data?.dataList.length && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div role="status" className="py-6 text-center">
                      {isPending ? "조회 중…" : "조회 결과가 없습니다."}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
        <nav
          aria-label="페이지 이동"
          className="mt-4 flex items-center justify-center gap-4"
        >
          <Button
            variant="outline"
            disabled={params.page === 1}
            onClick={() => setParams({ ...params, page: params.page - 1 })}
          >
            이전
          </Button>
          {params.page} 페이지
          <Button
            variant="outline"
            disabled={isError || !data?.hasNext || params.page >= 2147483647}
            onClick={() => setParams({ ...params, page: params.page + 1 })}
          >
            다음
          </Button>
        </nav>
      </DashboardPageLayoutBody>
    </DashboardPageLayout>
  );
}
