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
import { useFaqChange, useFaqUpload } from "@/queries/faqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogFooter } from "@/components/ui/dialog";
import { ChevronUp } from "lucide-react";

const kinds = {
  paragraph: "본문",
  heading: "제목",
  bullet: "글머리표",
  image: "이미지",
};

function Preview({ draft }: { draft: Draft }) {
  return (
    <section className="w-[375px] max-w-full self-start rounded-xl border bg-white px-4 pb-4 text-base leading-6 break-words">
      <div className="flex min-h-14 items-center justify-between py-3 font-medium">
        {draft.question || "질문"}
        <ChevronUp size={20} className="shrink-0 text-gray-400" />
      </div>
      <div className="space-y-2 whitespace-pre-wrap text-[#525a66]">
        {draft.answerBlockList.map((b, i) =>
          b.type === "image" ? (
            b.imageURL && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                className="h-auto w-full"
                alt="답변 이미지"
                src={b.imageURL}
              />
            )
          ) : b.type === "heading" ? (
            <h3 key={i} className="font-semibold text-[#1d2024]">
              {b.text}
            </h3>
          ) : b.type === "bullet" ? (
            <div key={i} className="flex gap-1">
              <span>•</span>
              <p className="min-w-0">{b.text}</p>
            </div>
          ) : (
            <p key={i}>{b.text}</p>
          ),
        )}
      </div>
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
  const upload = useFaqUpload();
  const busy = save.isPending || upload.isPending;
  const blocks = draft.answerBlockList;
  const update = (answerBlockList: Block[]) =>
    setDraft({ ...draft, answerBlockList });
  const replace = (i: number, b: Block) =>
    update(blocks.map((old, index) => (index === i ? b : old)));
  const move = (i: number, delta: number) => {
    const next = blocks.slice();
    next.splice(i + delta, 0, ...next.splice(i, 1));
    update(next);
  };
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
          {blocks.map((b, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <strong className="mr-auto">
                  {i + 1}. {kinds[b.type]}
                </strong>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!i}
                  onClick={() => move(i, -1)}
                >
                  위로
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={i === blocks.length - 1}
                  onClick={() => move(i, 1)}
                >
                  아래로
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    update(blocks.filter((_, index) => index !== i))
                  }
                >
                  제거
                </Button>
              </div>
              {b.type === "image" ? (
                <Input
                  aria-label="이미지 업로드"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file)
                      upload.mutate(file, {
                        onSuccess: (imageURL) =>
                          replace(i, { type: "image", imageURL }),
                      });
                  }}
                />
              ) : (
                <Textarea
                  aria-label={kinds[b.type]}
                  value={b.text}
                  maxLength={10000}
                  onChange={(e) =>
                    replace(i, { type: b.type, text: e.target.value })
                  }
                />
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(kinds) as Block["type"][]).map((type) => (
              <Button
                key={type}
                disabled={blocks.length >= 100}
                variant="outline"
                onClick={() =>
                  update([
                    ...blocks,
                    type === "image"
                      ? { type, imageURL: "" }
                      : { type, text: "" },
                  ])
                }
              >
                + {kinds[type]}
              </Button>
            ))}
          </div>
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
