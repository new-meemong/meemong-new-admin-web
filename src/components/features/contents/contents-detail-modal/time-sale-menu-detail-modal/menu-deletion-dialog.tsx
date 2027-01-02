import { useState } from "react";
import { toast } from "react-toastify";
import { AssigneePicker } from "@/components/features/support-chat/support-chat-assignee-picker";
import type { SupportChatAssignee } from "@/components/features/support-chat/support-chat-model";
import {
  deletionReasons,
  supportsDeletion,
  type DeletionNotice,
} from "./deletion-notice";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ITimeSaleMenu } from "@/models/timeSaleMenus";
import { useDeleteTimeSaleMenuMutation } from "@/queries/timeSaleMenus";
import { ApiError } from "@/apis/core";
import { timeSaleMenuAPI } from "@/apis/timeSaleMenus";
import { resolveFirestoreDatabaseId } from "@/lib/firebase/database";

function canNotify(menu: ITimeSaleMenu) {
  const user = menu.userInfo;
  return (
    Number.isSafeInteger(menu.designerUserId) &&
    menu.designerUserId > 0 &&
    user?.userId === menu.designerUserId &&
    user.role === 2 &&
    !user.isDeleted &&
    !user.deletedAt
  );
}

async function notifyDesigner(
  menuId: number,
  userId: number,
  displayName: string | undefined,
  text: string,
  assignee: SupportChatAssignee,
) {
  const { ensureSupportAdminSession } = await import(
    "@/lib/firebase/support-chat"
  );
  const { sendSupportNotice } = await import("@/apis/firestore/supportNotice");
  const { adminId } = await ensureSupportAdminSession();
  await sendSupportNotice({
    userId,
    displayName,
    role: "DESIGNER",
    adminId,
    assignee,
    text,
    messageId: `menu_deleted_${menuId}`,
  });
}

// 삭제로 상세 화면이 사라져도 전역 토스트에서 안내만 다시 보낼 수 있어야 한다.
function RetryNotice({
  menuId,
  retry,
  closeToast,
}: {
  menuId: number;
  retry: () => Promise<void>;
  closeToast: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      메뉴 #{menuId} 삭제 완료 · 운영팀 메시지 전송 실패
      <Button
        variant="outline"
        className="mt-2 text-black"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await retry();
            closeToast();
            toast.success("운영팀 메시지를 보냈습니다.");
          } catch {
            setBusy(false);
            toast.error("메시지를 보내지 못했습니다. 다시 시도해 주세요.");
          }
        }}
      >
        {busy ? "전송 중" : "메시지 재전송"}
      </Button>
    </div>
  );
}

export function MenuDeletionDialog({
  menu,
  initialNotice,
  onCancel,
  onDeleted,
}: {
  menu: ITimeSaleMenu;
  initialNotice: DeletionNotice;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const [assignee, setAssignee] = useState<SupportChatAssignee | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState<"check" | "missing" | null>(null);
  const deletion = useDeleteTimeSaleMenuMutation();
  const [codes, setCodes] = useState(initialNotice.codes);
  const [custom, setCustom] = useState(initialNotice.custom);
  const selected = codes.map((code) =>
    code === "CUSTOM"
      ? custom.trim()
      : deletionReasons.find(([key]) => key === code)?.[1],
  );
  const valid = selected.length > 0 && selected.every(Boolean);
  const text = `다음 리뷰특가 메뉴가 삭제되었습니다.\n‘${menu.name}’\n\n삭제 사유\n${selected.map((reason) => "• " + reason).join("\n")}`;

  const blocked =
    resolveFirestoreDatabaseId() !== "meemong-chat"
      ? "운영 어드민에서만 운영팀 메시지를 보낼 수 있습니다."
      : !supportsDeletion(menu.priceVerification?.status)
        ? "현재 판정 상태에서는 삭제할 수 없습니다."
        : !canNotify(menu)
          ? "디자이너 계정을 확인할 수 없습니다."
          : text.length > 1000
            ? "메시지가 1,000자를 초과합니다. 사유를 줄여 주세요."
            : "";

  async function checkDeletion() {
    setBusy(true);
    try {
      await timeSaleMenuAPI.getById(menu.id);
      setRecovery(null);
      setError("메뉴가 남아 있습니다. 다시 확인한 후 삭제해 주세요.");
    } catch (e) {
      // 404만으로는 누가 삭제했는지 알 수 없어 담당자가 발송 여부를 결정한다.
      if (
        e instanceof ApiError &&
        e.status === 404 &&
        e.code === "NOT_FOUND_ERROR"
      ) {
        setRecovery("missing");
        setError(
          "메뉴가 더 이상 조회되지 않습니다. 다른 담당자가 삭제했을 수도 있으니 삭제 사유가 맞는 경우에만 메시지를 보내 주세요.",
        );
      } else {
        setRecovery("check");
        setError(
          "삭제 결과를 확인하지 못했습니다. 연결 후 다시 확인해 주세요.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!valid || !assignee || blocked || busy) return;
    if (recovery === "check") return checkDeletion();
    if (recovery === "missing") return finish(assignee);
    setBusy(true);
    setError("");
    try {
      const { ensureSupportAdminSession } = await import(
        "@/lib/firebase/support-chat"
      );
      await ensureSupportAdminSession();
      // 삭제 API에는 접수 버전 조건이 없어 확인창을 연 뒤 변경된 접수를 먼저 거른다.
      const latest = await timeSaleMenuAPI.getById(menu.id);
      if (
        !canNotify(latest) ||
        latest.id !== menu.id ||
        latest.designerUserId !== menu.designerUserId ||
        !latest.priceVerification ||
        latest.priceVerification.status !== menu.priceVerification?.status ||
        latest.priceVerification.submissionVersion !==
          menu.priceVerification?.submissionVersion ||
        latest.name !== menu.name ||
        latest.originalPrice !== menu.originalPrice ||
        latest.discountPrice !== menu.discountPrice
      ) {
        throw new Error("메뉴 정보가 변경됐습니다. 상세를 다시 열어 주세요.");
      }
      try {
        await deletion.mutateAsync(menu.id);
      } catch (e) {
        if (e instanceof ApiError && e.status < 500) throw e;
        return checkDeletion();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "삭제를 완료하지 못했습니다.");
      setBusy(false);
      return;
    }
    finish(assignee);
  }

  function finish(assignee: SupportChatAssignee) {
    const send = () =>
      notifyDesigner(
        menu.id,
        menu.designerUserId,
        menu.userInfo?.displayName,
        text,
        assignee,
      );
    void send().then(
      () => toast.success("메뉴를 삭제하고 운영팀 메시지를 보냈습니다."),
      () => {
        toast.error(
          ({ closeToast }) => (
            <RetryNotice
              menuId={menu.id}
              retry={send}
              closeToast={closeToast}
            />
          ),
          { autoClose: false, closeOnClick: false, draggable: false },
        );
      },
    );
    onDeleted();
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) {
          if (recovery === "missing") onDeleted();
          else onCancel();
        }
      }}
    >
      <DialogContent
        onEscapeKeyDown={(event) => event.stopPropagation()}
        className="max-h-[90dvh] overflow-y-auto"
      >
        <DialogTitle>리뷰특가 메뉴 삭제</DialogTitle>
        <DialogDescription>
          삭제한 메뉴는 복구할 수 없습니다. 삭제 후 {menu.userInfo?.displayName}{" "}
          (D-{menu.designerUserId})님에게 다음 메시지를 보냅니다.
        </DialogDescription>
        <fieldset disabled={busy || !!recovery} className="space-y-2 text-sm">
          <legend className="mb-2 font-semibold">
            보낼 삭제 사유 · 1개 이상
          </legend>
          {deletionReasons.map(([code, label]) => (
            <label key={code} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={codes.includes(code)}
                onChange={(e) =>
                  setCodes(
                    e.target.checked
                      ? [...codes, code]
                      : codes.filter((value) => value !== code),
                  )
                }
              />
              {label}
            </label>
          ))}
          {codes.includes("CUSTOM") && (
            <Textarea
              aria-label="직접 입력 사유"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              required
            />
          )}
        </fieldset>
        {valid && (
          <p className="max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-4 text-sm">
            {text}
          </p>
        )}
        <fieldset
          disabled={busy || !!blocked}
          className="flex items-center gap-3"
        >
          발송 담당자{" "}
          <AssigneePicker
            value={assignee}
            onChange={setAssignee}
            align="left"
            placeholder="담당자 선택"
          />
        </fieldset>
        {(blocked || error) && (
          <p role="alert" className="text-sm text-red-600">
            {blocked || error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={recovery === "missing" ? onDeleted : onCancel}
          >
            {recovery === "missing" ? "보내지 않고 닫기" : "취소"}
          </Button>
          <Button
            variant="destructive"
            disabled={busy || !valid || !!blocked || !assignee}
            onClick={confirm}
          >
            {busy
              ? "처리 중"
              : recovery === "check"
                ? "삭제 결과 확인"
                : recovery === "missing"
                  ? "메시지만 전송"
                  : "삭제 후 메시지 전송"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
