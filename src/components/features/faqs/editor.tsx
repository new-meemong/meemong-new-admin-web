import { useState } from "react";
import {
  type Block,
  type Draft,
  type Row,
  type Target,
  targets,
  faqs,
  fields,
} from "@/apis/faqs";
import { useFaqChange } from "@/queries/faqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BlockEditor, BlockPreview } from "@/components/shared/content-blocks";
import { useContentUpload } from "@/queries/app-content";
import { DialogFooter } from "@/components/ui/dialog";
import { ChevronUp } from "lucide-react";

function Preview({ draft }: { draft: Draft }) {
  return (
    <section className="w-[375px] max-w-full self-start rounded-xl border bg-white px-4 pb-4 text-base leading-6 break-words">
      <div className="flex min-h-14 items-center justify-between py-3 font-medium">
        {draft.question || "질문"}
        <ChevronUp size={20} className="shrink-0 text-gray-400" />
      </div>
      <BlockPreview blocks={draft.answerBlockList} alt="답변 이미지" />
    </section>
  );
}

export function Editor({
  original,
  close,
}: {
  original?: Draft & Row;
  close: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    original
      ? {
          question: original.question,
          target: original.target,
          answerBlockList: original.answerBlockList,
        }
      : {
          question: "",
          target: "ALL",
          answerBlockList: [{ type: "paragraph", text: "" }],
        },
  );
  const save = useFaqChange();
  const upload = useContentUpload();
  const busy = save.isPending || upload.isPending;
  const blocks = draft.answerBlockList;
  const update = (answerBlockList: Block[]) =>
    setDraft({ ...draft, answerBlockList });
  const valid =
    draft.question.trim() &&
    blocks.length &&
    blocks.every((b) => (b.type === "image" ? b.imageURL : b.text.trim())) &&
    Object.keys(fields(draft, original)).length;
  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-[1fr_375px]">
        <fieldset
          disabled={busy}
          className="min-w-0 space-y-3 disabled:pointer-events-none"
        >
          <label className="flex items-center gap-3">
            대상
            <select
              className="rounded border p-2"
              value={draft.target}
              onChange={(e) =>
                setDraft({ ...draft, target: e.target.value as Target })
              }
            >
              {Object.entries(targets).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Input
            aria-label="질문"
            placeholder="질문"
            value={draft.question}
            maxLength={255}
            onChange={(e) => setDraft({ ...draft, question: e.target.value })}
          />
          <BlockEditor blocks={blocks} update={update} upload={upload} />
        </fieldset>
        <div className="space-y-3">
          <strong>앱 미리보기</strong>
          <Preview draft={draft} />
        </div>
      </div>
      {upload.isPending && <p>이미지 업로드 중…</p>}
      {(save.error || upload.error) && (
        <p role="alert">{(save.error ?? upload.error)?.message}</p>
      )}
      <DialogFooter className="sticky bottom-0 bg-white py-2">
        <Button variant="outline" disabled={busy} onClick={close}>
          취소
        </Button>
        <Button
          disabled={!valid || busy}
          onClick={() =>
            save.mutate(() => faqs.save(draft, original), { onSuccess: close })
          }
        >
          저장
        </Button>
      </DialogFooter>
    </div>
  );
}
