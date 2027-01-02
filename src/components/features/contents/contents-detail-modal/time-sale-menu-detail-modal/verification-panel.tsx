import { useId, useState } from "react";
import { TimeSaleMenuInfo } from "../../time-sale-menu-app-preview/menu-info";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  DecisionStatus,
  ITimeSaleMenu,
  verificationLabels,
} from "@/models/timeSaleMenus";
import { useVerificationDecision } from "@/queries/timeSaleMenus";
import { formatDate } from "@/utils/date";
import { formatPrice } from "@/utils/price";
import { toast } from "react-toastify";

const reasons = [
  ["MENU_OR_PRICE_NOT_VISIBLE", "메뉴 이름·가격이 안 보임"],
  ["PRICE_MISMATCH", "가격 수정필요"],
  ["NOT_NAVER_RESERVATION", "네이버 예약 화면 아님"],
  ["OWNERSHIP_UNCLEAR", "본인 메뉴 확인 불가"],
  ["DIFFERENT_TREATMENT", "다른 시술"],
  ["NAVER_PRICE_CHANGED", "네이버 가격 바뀜"],
  ["NOT_CHEAPER_THAN_NAVER", "네이버보다 저렴하지 않음"],
  ["CUSTOM", "직접 입력"],
] as const;

function httpUrl(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol)) return url.href;
  } catch {
    return undefined;
  }
  return undefined;
}

export function VerificationPanel({
  menu,
  onSaved,
  onNext,
  onReload,
  onDeleteRequest,
}: {
  menu: ITimeSaleMenu;
  onSaved: () => Promise<void>;
  onNext: () => Promise<void>;
  onDeleteRequest?: (text: string) => void;
  onReload: () => Promise<unknown>;
}) {
  const v = menu.priceVerification;
  const [decision, setDecision] = useState<DecisionStatus | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const custom = codes.includes("CUSTOM");
  const hintId = useId();
  const trimmedTitle = title.trim();
  const descriptionLength = [...description].length;
  const descriptionInvalid = descriptionLength > 200;
  const mutation = useVerificationDecision();
  const capture = httpUrl(v?.imageUrl);
  const naver = httpUrl(
    menu.naverReservationUrl ?? menu.designer?.storeReservationUrl,
  );
  const waitingDays = v?.submittedAt
    ? Math.max(
        0,
        Math.floor((Date.now() - Date.parse(v.submittedAt)) / 86400000),
      )
    : null;
  const choices: DecisionStatus[] =
    v?.status === "PENDING"
      ? ["VERIFIED", "REJECTED"]
      : v?.status === "VERIFIED"
        ? ["CANCELED"]
        : [];
  const saveHints: string[] = [];
  if (busy) {
    saveHints.push("처리 중입니다. 잠시 기다려 주세요.");
  } else if (!choices.length) {
    saveHints.push("현재 접수 상태에서는 판정을 저장할 수 없습니다.");
  } else if (!decision || !choices.includes(decision)) {
    saveHints.push("판정을 선택해 주세요.");
  } else {
    if (decision !== "VERIFIED" && !codes.length)
      saveHints.push("판정 사유를 1개 이상 선택해 주세요.");
    if (custom && !trimmedTitle)
      saveHints.push("직접 입력 사유의 제목을 입력해 주세요.");
    if (custom && descriptionInvalid)
      saveHints.push(
        `내용을 200자 이내로 줄여 주세요. (현재 ${descriptionLength}자)`,
      );
  }
  const saveDisabled = saveHints.length > 0;
  const deletionReasons = codes.map((code) =>
    code === "CUSTOM"
      ? [trimmedTitle, description.trim()].filter(Boolean).join("\n")
      : reasons.find(([key]) => key === code)?.[1],
  );
  const notice = `다음 리뷰특가 메뉴가 삭제되었습니다.\n‘${menu.name}’\n\n삭제 사유\n${deletionReasons.map((reason) => "• " + reason).join("\n")}`;
  const labels = {
    VERIFIED: "인증",
    REJECTED: "인증 안 됨",
    CANCELED: "인증 취소",
  };
  const decisions = menu.priceVerificationDecisionList ?? [];
  const submissions = new Map<number, string>();
  for (const row of [...decisions, ...(v ? [v] : [])]) {
    if (row.submittedAt)
      submissions.set(row.submissionVersion, row.submittedAt);
  }
  const history = [
    ...Array.from(submissions.values(), (time) => ({
      time,
      label: "디자이너 접수",
    })),
    ...decisions.map((row) => ({
      time: row.decidedAt,
      label:
        row.status === "CANCELED"
          ? "인증 취소"
          : verificationLabels[row.status],
    })),
  ];
  history.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));

  async function save() {
    if (!v || !decision || saveDisabled) return;
    setBusy(true);
    try {
      await mutation.mutateAsync({
        id: menu.id,
        status: decision,
        submissionVersion: v.submissionVersion,
        reasonCodeList: codes,
        ...(custom && {
          customReason: {
            title: trimmedTitle,
            ...(description.trim() && { description }),
          },
        }),
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "판정을 저장하지 못했습니다.",
      );
      await onReload().finally(() => setBusy(false));
      return;
    }
    toast.success("판정을 저장했습니다.");
    try {
      await onSaved();
    } catch {
      toast.error("목록을 다시 불러오지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,520fr)_minmax(0,480fr)_minmax(0,712fr)] gap-8 overflow-auto py-6">
        <section>
          <h3 className="mb-3 text-lg font-semibold">제출한 캡처</h3>
          {capture ? (
            <>
              <img
                className="h-[600px] w-full rounded-xl bg-gray-200 object-contain"
                src={capture}
                alt="디자이너가 올린 네이버 예약 캡처"
              />
              <a href={capture} target="_blank" rel="noreferrer">
                새 탭에서 크게 보기
              </a>
            </>
          ) : (
            "제출한 캡처가 없어요"
          )}
          {naver && (
            <a
              className="ml-4 underline"
              href={naver}
              target="_blank"
              rel="noreferrer"
            >
              네이버 예약 링크 열기
            </a>
          )}
          {v?.submittedAt && (
            <p>{formatDate(v.submittedAt, "MM.DD HH:mm")} 접수</p>
          )}
        </section>
        <section>
          <h3 className="mb-3 text-lg font-semibold">앱 미리보기</h3>
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white pb-5">
            <div className="aspect-[480/400] w-full bg-gray-300">
              {httpUrl(menu.thumbnailImageUrl) && (
                <img
                  className="h-full w-full object-cover"
                  src={menu.thumbnailImageUrl!}
                  alt="상품 사진"
                />
              )}
            </div>
            <div className="flex flex-col gap-1.5 px-5 pt-5 leading-normal">
              <strong className="text-xl text-gray-800">{menu.name}</strong>
              <del className="text-[17px] text-gray-400">
                {formatPrice(menu.originalPrice)}
              </del>
              <div className="flex items-baseline gap-1.5 text-2xl font-bold">
                {menu.originalPrice > 0 && (
                  <span className="text-red-500">
                    {Math.round(
                      100 * (1 - menu.discountPrice / menu.originalPrice),
                    )}
                    %
                  </span>
                )}
                <span className="text-gray-800">
                  {formatPrice(menu.discountPrice)}
                </span>
              </div>
              <div className="text-sm text-gray-700">
                <strong>
                  {menu.extraCostDescription == null
                    ? "추가비용 미입력"
                    : menu.extraCostDescription === ""
                      ? "추가비용 없음"
                      : "추가비용 있음"}
                </strong>
                {menu.extraCostDescription && (
                  <p className="whitespace-pre-wrap break-words">
                    {menu.extraCostDescription}
                  </p>
                )}
              </div>
              <TimeSaleMenuInfo menu={menu} />
            </div>
          </div>
        </section>
        <section>
          <h3 className="mb-4 text-lg font-semibold">
            판정{" "}
            <small>
              {v?.status === "PENDING" && waitingDays != null
                ? `확인 중 ${waitingDays}일째`
                : verificationLabels[v?.status ?? "NONE"]}
            </small>
          </h3>
          <fieldset disabled={busy} className="flex gap-4">
            {choices.map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="decision"
                  checked={decision === value}
                  onChange={() => {
                    setDecision(value);
                    setCodes([]);
                    setTitle("");
                    setDescription("");
                  }}
                />{" "}
                {labels[value]}
              </label>
            ))}
          </fieldset>
          {(decision === "REJECTED" || decision === "CANCELED") && (
            <fieldset disabled={busy} className="my-5 space-y-2">
              <legend>이유 · 1개 이상</legend>
              {reasons
                .filter(([code]) =>
                  decision === "CANCELED"
                    ? [
                        "OWNERSHIP_UNCLEAR",
                        "DIFFERENT_TREATMENT",
                        "NAVER_PRICE_CHANGED",
                        "CUSTOM",
                      ].includes(code)
                    : code !== "NAVER_PRICE_CHANGED",
                )
                .map(([code, label]) => (
                  <label className="block" key={code}>
                    <input
                      type="checkbox"
                      checked={codes.includes(code)}
                      onChange={(e) =>
                        setCodes(
                          e.target.checked
                            ? [...codes, code]
                            : codes.filter((c) => c !== code),
                        )
                      }
                    />{" "}
                    {label}
                  </label>
                ))}
              {custom && (
                <div className="flex w-full max-w-[480px] flex-col gap-3 pl-[26px]">
                  <label className="flex flex-col gap-[6px]">
                    <span className="flex h-4 items-center gap-[6px] text-[13px] leading-4 font-semibold text-[#1f2937]">
                      제목{" "}
                      <span className="text-xs leading-4 font-normal text-[#9ca3af]">
                        디자이너에게 빨간 글씨로 보여요
                      </span>
                    </span>
                    <Input
                      aria-label="제목"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      aria-invalid={!trimmedTitle}
                      className="h-10 w-full rounded-[6px] border-[#d1d5db] px-3 py-[10px] text-[14px] leading-[17px] text-[#1f2937]"
                    />
                  </label>
                  <label className="flex flex-col gap-[6px]">
                    <span className="flex h-4 items-center gap-[6px] text-[13px] leading-4 font-semibold text-[#1f2937]">
                      내용{" "}
                      <span className="text-xs leading-4 font-normal text-[#9ca3af]">
                        디자이너에게 회색 글씨로 보여요
                      </span>
                    </span>
                    <Textarea
                      aria-label="내용"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      aria-invalid={descriptionInvalid}
                      className="h-20 w-full resize-none rounded-[6px] border-[#d1d5db] px-3 py-[10px] text-[14px] leading-[17px] text-[#1f2937]"
                    />
                  </label>
                </div>
              )}
            </fieldset>
          )}
          <h4 className="mt-5 font-semibold">판정 기록</h4>
          {history
            .filter((row) => row.time)
            .map((row, i) => (
              <p key={i}>
                {formatDate(row.time!, "MM.DD HH:mm")}　{row.label}
              </p>
            ))}
        </section>
      </div>
      <div className="border-t py-5">
        <div
          id={hintId}
          role="status"
          className="text-center text-sm text-gray-700"
        >
          {saveHints.map((hint) => (
            <p key={hint}>{hint}</p>
          ))}
        </div>
        <div
          className={`flex justify-center gap-4 ${saveDisabled ? "mt-2" : ""}`}
        >
          {v?.status === "PENDING" && (
            <Button
              variant="outline"
              className="h-[51px] w-[200px]"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onNext();
                } catch {
                  toast.error("다음 메뉴를 불러오지 못했습니다.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              건너뛰기
            </Button>
          )}
          {decision === "REJECTED" && onDeleteRequest && (
            <Button
              variant="destructive"
              className="h-[49px] w-[200px]"
              disabled={saveDisabled}
              onClick={() => onDeleteRequest(notice)}
            >
              사유 전송 및 메뉴 삭제
            </Button>
          )}
          <Button
            className="h-[49px] w-[200px]"
            disabled={saveDisabled}
            aria-describedby={saveDisabled ? hintId : undefined}
            onClick={save}
          >
            판정 저장
          </Button>
        </div>
      </div>
    </div>
  );
}
