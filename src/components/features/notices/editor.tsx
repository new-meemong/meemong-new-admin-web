import { Megaphone } from "lucide-react";
import { useRef, useState } from "react";
import {
  type Notice,
  type NoticeDraft,
  noticeFields,
  invalidPinPeriod,
} from "@/apis/notices";
import { type Target, targets } from "@/apis/app-content";
import { useContentUpload } from "@/queries/app-content";
import { useSaveNotice } from "@/queries/notices";
import { BlockEditor, BlockPreview } from "@/components/shared/content-blocks";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

export function koreaTime(value: string) {
  return new Date(Date.parse(value) + 9 * 3600000).toISOString().slice(0, 19);
}
function fromInput(value: string) {
  return value && /^\d{4}-/.test(value) ? value + "+09:00" : undefined;
}
export function NoticeEditor({
  original,
  close,
}: {
  original?: Notice;
  close: () => void;
}) {
  const [draft, set] = useState<NoticeDraft>(() =>
    original
      ? {
          title: original.title,
          summary: original.summary,
          bodyBlockList: original.bodyBlockList,
          target: original.target,
          publishedAt: original.publishedAt,
          isHidden: original.isHidden,
          isPinned: original.isPinned,
          pinEndAt: original.isPinned ? original.pinEndAt : null,
        }
      : {
          title: "",
          summary: "",
          target: "ALL",
          bodyBlockList: [{ type: "paragraph", text: "" }],
          isHidden: false,
          isPinned: false,
          pinEndAt: null,
        },
  );
  const controls = useRef<HTMLFieldSetElement>(null);
  const save = useSaveNotice();
  const upload = useContentUpload();
  const busy = save.isPending || upload.isPending;
  const [error, setError] = useState("");
  const update = (patch: Partial<NoticeDraft>) => {
    setError("");
    set({ ...draft, ...patch });
  };
  const locked = !!original && Date.parse(original.publishedAt) <= Date.now();
  const changes = noticeFields(draft, original);
  const changed = Object.keys(changes).length > 0;
  const submit = () => {
    if (busy || !changed) return;
    // 일부만 입력한 일시는 빈 문자열로 전달되므로 즉시 게시와 구분한다.
    if (controls.current?.querySelector("input:invalid"))
      return setError("날짜와 시간을 끝까지 입력해 주세요.");
    const now = Date.now();
    if (
      !draft.title.trim() ||
      !draft.summary.trim() ||
      !draft.bodyBlockList.length ||
      draft.bodyBlockList.some((b) =>
        b.type === "image" ? !b.imageURL : !b.text.trim(),
      )
    )
      return setError(
        "제목, 요약, 본문을 모두 입력하고 빈 블록은 제거해 주세요.",
      );
    const published = draft.publishedAt ? Date.parse(draft.publishedAt) : now;
    if (original && !draft.publishedAt)
      return setError("게시 일시를 입력해 주세요.");
    if (
      draft.publishedAt &&
      draft.publishedAt !== original?.publishedAt &&
      !(published > now)
    )
      return setError("예약 게시 일시는 현재보다 이후로 선택해 주세요.");
    if (invalidPinPeriod(draft, changes, now))
      return setError("고정 종료 일시는 현재와 게시 일시보다 늦어야 합니다.");
    const action = draft.isHidden
      ? "내림 상태로 저장"
      : published > now
        ? "예약 게시"
        : original && !original.isHidden
          ? "수정"
          : original?.isHidden
            ? "다시 게시"
            : "즉시 게시";
    if (
      !window.confirm(
        targets[draft.target] +
          " 대상 공지를 " +
          action +
          "하시겠습니까?" +
          (draft.isPinned && !original?.isPinned
            ? "\n기존 상단 고정 공지는 즉시 해제됩니다."
            : ""),
      )
    )
      return;
    save.mutate({ draft, original }, { onSuccess: close });
  };
  const date = koreaTime(draft.publishedAt || new Date().toISOString())
    .slice(0, 10)
    .replaceAll("-", ".");
  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-[1fr_375px]">
        <fieldset
          ref={controls}
          disabled={busy}
          className="min-w-0 space-y-3 disabled:pointer-events-none"
        >
          <div className="flex flex-wrap items-center gap-4">
            <label>
              대상{" "}
              <select
                className="rounded border p-2"
                value={draft.target}
                onChange={(e) => update({ target: e.target.value as Target })}
              >
                {Object.entries(targets).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.isHidden}
                onChange={(e) =>
                  update(
                    e.target.checked
                      ? { isHidden: true, isPinned: false, pinEndAt: null }
                      : { isHidden: false },
                  )
                }
              />{" "}
              내리기
            </label>
            <label>
              <input
                type="checkbox"
                disabled={draft.isHidden}
                checked={draft.isPinned}
                onChange={(e) =>
                  update({ isPinned: e.target.checked, pinEndAt: null })
                }
              />{" "}
              상단 고정
            </label>
          </div>
          <label className="block text-sm">
            게시 일시 (한국 시간){!original && " · 비우면 즉시 게시"}
            <Input
              className="w-full"
              type="datetime-local"
              max="9999-12-31T23:59:59"
              step="1"
              disabled={locked}
              value={draft.publishedAt ? koreaTime(draft.publishedAt) : ""}
              onChange={(e) =>
                update({ publishedAt: fromInput(e.target.value) })
              }
            />
          </label>
          {draft.isPinned && (
            <label className="block text-sm">
              고정 종료 일시 (한국 시간) · 비우면 직접 해제할 때까지 유지
              <Input
                className="w-full"
                type="datetime-local"
                max="9999-12-31T23:59:59"
                step="1"
                value={draft.pinEndAt ? koreaTime(draft.pinEndAt) : ""}
                onChange={(e) =>
                  update({ pinEndAt: fromInput(e.target.value) ?? null })
                }
              />
            </label>
          )}
          <Input
            className="w-full"
            aria-label="공지 제목"
            placeholder="공지 제목"
            maxLength={255}
            value={draft.title}
            onChange={(e) => update({ title: e.target.value })}
          />
          <Input
            className="w-full"
            aria-label="알림 목록 요약"
            placeholder="알림 목록 요약"
            maxLength={255}
            value={draft.summary}
            onChange={(e) => update({ summary: e.target.value })}
          />
          <BlockEditor
            blocks={draft.bodyBlockList}
            update={(bodyBlockList) => update({ bodyBlockList })}
            upload={upload}
          />
        </fieldset>
        <div className="min-w-0 space-y-3 break-words lg:sticky lg:top-0 lg:max-h-[70vh] lg:self-start lg:overflow-y-auto">
          <strong>알림 목록 미리보기</strong>
          <div className="flex items-start gap-3 rounded-xl border p-4">
            <div className="relative rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Megaphone size={20} />
              <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-red-500" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="shrink-0 rounded bg-blue-600 px-1 text-xs font-semibold text-white">
                  공지
                </span>
                <span className="truncate text-sm font-semibold">
                  {draft.title || "공지 제목"}
                </span>
              </div>
              <p className="truncate text-sm text-gray-600">{draft.summary}</p>
              <p className="mt-1 text-xs text-gray-500">{date}</p>
            </div>
          </div>
          <strong>공지 상세 미리보기</strong>
          <div className="rounded-xl border p-4">
            <h2 className="text-xl font-semibold">
              {draft.title || "공지 제목"}
            </h2>
            <p className="mb-4 text-sm text-gray-500">{date}</p>
            <BlockPreview blocks={draft.bodyBlockList} alt="공지 이미지" />
          </div>
        </div>
      </div>
      <DialogFooter className="sticky bottom-0 items-center bg-white py-2">
        {upload.isPending && <p>이미지 업로드 중…</p>}
        {(error || save.error || upload.error) && (
          <p role="alert" className="mr-auto text-sm text-red-600">
            {error || save.error?.message || upload.error?.message}
          </p>
        )}
        <Button variant="outline" disabled={busy} onClick={close}>
          취소
        </Button>
        <Button disabled={busy || !changed} onClick={submit}>
          저장
        </Button>
      </DialogFooter>
    </div>
  );
}
