import {
  collection,
  documentId,
  endBefore,
  getCountFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAt,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { ensureSupportAdminSession } from "@/lib/firebase/support-chat";

export async function findRefundChat(
  requestId: number,
  menuId: number,
  designerId: number,
  customerId: number,
) {
  await ensureSupportAdminSession();
  const participants = [designerId, customerId]
    .sort((a, b) => a - b)
    .map(String);
  // 채팅 어드민의 review-special 상세는 메뉴·원래 참여자·방 인스턴스로 구성된 v2 방을 연다.
  // 퇴장하면 participantsIds는 바뀌므로 불변 participantIds를 대조한다.
  const prefix = `v2_reviewSpecial_REVIEW_SPECIAL_${menuId}_${participants.join("_")}_`;
  const snapshot = await getDocsFromServer(
    query(
      collection(db, "reviewSpecialChatChannels"),
      orderBy(documentId()),
      startAt(prefix),
      endBefore(prefix + "\uf8ff"),
    ),
  );
  const rooms = snapshot.docs.filter((room) => {
    const data = room.data();
    return (
      data.schemaVersion === 2 &&
      data.channelType === "reviewSpecial" &&
      data.postType === "REVIEW_SPECIAL" &&
      data.postId === String(menuId) &&
      data.channelId === room.id &&
      typeof data.roomInstanceId === "string" &&
      data.roomInstanceId.trim() &&
      room.id === prefix + data.roomInstanceId &&
      Array.isArray(data.participantIds) &&
      data.participantIds.length === 2 &&
      data.participantIds.every(
        (id: unknown, i: number) => id === participants[i],
      )
    );
  });
  const current = rooms.filter(
    (room) =>
      String(room.data().latestReviewSpecialReservationRequestId) ===
      String(requestId),
  );
  if (current.length) return current.length === 1 ? current[0].id : null;

  // 구버전이 같은 방을 재사용한 경우 최신 예약 번호가 덮인다. 대화 내용은 읽지 않고 예약 메타 일치만 확인한다.
  const matches = await Promise.all(
    rooms.map(async (room) => {
      const count = await getCountFromServer(
        query(
          collection(room.ref, "messages"),
          where("metaPathList", "array-contains", {
            key: "REVIEW_SPECIAL_RESERVATION_REQUEST_ID",
            value: String(requestId),
          }),
          limit(1),
        ),
      );
      return count.data().count > 0 ? room.id : null;
    }),
  );
  const ids = matches.filter(Boolean);
  return ids.length === 1 ? ids[0] : null;
}
