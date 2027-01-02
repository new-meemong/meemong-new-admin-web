import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { supportDb } from "@/lib/firebase/support-chat";
import type {
  SupportChatAssignee,
  SupportCustomerRole,
} from "@/components/features/support-chat/support-chat-model";

export async function sendSupportNotice({
  userId,
  displayName,
  role,
  adminId,
  assignee,
  text,
  messageId,
}: {
  userId: number | string;
  displayName?: string | null;
  role: SupportCustomerRole | null;
  adminId: string;
  assignee: SupportChatAssignee;
  text: string;
  /** 자동 안내는 재시도해도 같은 문서에만 기록하고, 기존 상담 담당자를 유지한다. */
  messageId?: string;
}) {
  const memberUserId = String(userId);
  const roomId = `member_${memberUserId}`;
  const roomRef = doc(supportDb, "supportRooms", roomId);
  const inboxRef = doc(supportDb, "supportInbox", roomId);
  const messages = collection(roomRef, "messages");
  const messageRef = messageId ? doc(messages, messageId) : doc(messages);
  if (messageId && (await getDocFromServer(messageRef)).exists()) return roomId;

  const [room, inbox] = await Promise.all([getDoc(roomRef), getDoc(inboxRef)]);
  const batch = writeBatch(supportDb);
  if (!room.exists()) {
    batch.set(roomRef, {
      roomId,
      kind: "member",
      ownerUid: memberUserId,
      memberUserId,
      createdAt: serverTimestamp(),
      // 문의 전이라 앱이 기록한 요약이 없으므로 검색 결과로 목록 표시용 요약을 채운다.
      ...(role
        ? {
            profile: {
              displayName: (displayName ?? "").slice(0, 40),
              role,
            },
          }
        : {}),
    });
  }
  const assignment = {
    assigneeName: assignee,
    assignedAt: serverTimestamp(),
    assignedBy: adminId,
  };
  if (!inbox.exists()) {
    batch.set(inboxRef, { roomId, ...assignment });
  } else if (
    inbox.data().assigneeName !== assignee &&
    (!messageId || !inbox.data().assigneeName)
  ) {
    batch.update(inboxRef, assignment);
  }
  batch.set(messageRef, {
    messageId: messageRef.id,
    sender: "operator",
    type: "notice",
    text: text.trim(),
    operatorId: adminId,
    // 공용 어드민 계정이라 작성자 대신 지정한 담당자 이름으로 표시한다.
    operatorName: assignee,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return roomId;
}
