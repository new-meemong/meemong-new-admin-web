import type { Block } from "@/apis/app-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { useContentUpload } from "@/queries/app-content";
const kinds = {
  paragraph: "본문",
  heading: "제목",
  bullet: "글머리표",
  image: "이미지",
};

export function BlockPreview({
  blocks,
  alt,
}: {
  blocks: Block[];
  alt: string;
}) {
  return (
    <div className="space-y-2 whitespace-pre-wrap text-[#525a66]">
      {blocks.map((b, i) =>
        b.type === "image" ? (
          b.imageURL && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} className="h-auto w-full" alt={alt} src={b.imageURL} />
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
  );
}
export function BlockEditor({
  blocks,
  update,
  upload,
}: {
  blocks: Block[];
  update: (blocks: Block[]) => void;
  upload: ReturnType<typeof useContentUpload>;
}) {
  const replace = (i: number, b: Block) =>
    update(blocks.map((old, index) => (index === i ? b : old)));
  const move = (i: number, delta: number) => {
    const next = blocks.slice();
    next.splice(i + delta, 0, ...next.splice(i, 1));
    update(next);
  };
  return (
    <>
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
              onClick={() => update(blocks.filter((_, index) => index !== i))}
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
                type === "image" ? { type, imageURL: "" } : { type, text: "" },
              ])
            }
          >
            + {kinds[type]}
          </Button>
        ))}
      </div>
    </>
  );
}
