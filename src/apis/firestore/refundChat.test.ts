import { beforeEach, expect, it, vi } from "vitest";
import { findRefundChat } from "./refundChat";

const { session, rooms, count } = vi.hoisted(() => ({
  session: vi.fn(),
  rooms: vi.fn(),
  count: vi.fn(),
}));
vi.mock("@/lib/firebase/support-chat", () => ({
  ensureSupportAdminSession: session,
}));
vi.mock("@/lib/firebase/client", () => ({ db: "meemong-chat" }));
vi.mock("firebase/firestore", () => ({
  collection: (...args: unknown[]) => args,
  query: (...args: unknown[]) => args,
  documentId: () => "id",
  orderBy: (v: string) => ["order", v],
  startAt: (v: string) => ["start", v],
  endBefore: (v: string) => ["end", v],
  getDocsFromServer: rooms,
  getCountFromServer: count,
  where: (...args: unknown[]) => args,
  limit: (n: number) => ["limit", n],
}));

const prefix = "v2_reviewSpecial_REVIEW_SPECIAL_50_7_12_";
function room(instance: string, latest: number, ids = ["7", "12"]) {
  const id = prefix + instance;
  return {
    id,
    ref: id,
    data: () => ({
      schemaVersion: 2,
      channelType: "reviewSpecial",
      postType: "REVIEW_SPECIAL",
      postId: "50",
      channelId: id,
      roomInstanceId: instance,
      participantIds: ids,
      participantsIds: [],
      latestReviewSpecialReservationRequestId: latest,
    }),
  };
}
beforeEach(() => {
  vi.resetAllMocks();
});

it("퇴장 여부와 무관하게 해당 메뉴와 원래 참여자 쌍에서 반환된 예약의 방만 고른다", async () => {
  rooms.mockResolvedValue({
    docs: [room("1", 14), room("random", 13), room("2", 13, ["7", "21"])],
  });
  await expect(findRefundChat(13, 50, 12, 7)).resolves.toBe(prefix + "random");
  expect(session).toHaveBeenCalledOnce();
  expect(rooms).toHaveBeenCalledWith([
    ["meemong-chat", "reviewSpecialChatChannels"],
    ["order", "id"],
    ["start", prefix],
    ["end", prefix + "\uf8ff"],
  ]);
  expect(count).not.toHaveBeenCalled();
});
it("재사용된 방은 이전 예약 메시지 메타가 일치할 때만 연결한다", async () => {
  rooms.mockResolvedValue({ docs: [room("1", 14), room("2", 15)] });
  count
    .mockResolvedValueOnce({ data: () => ({ count: 0 }) })
    .mockResolvedValueOnce({ data: () => ({ count: 1 }) });
  await expect(findRefundChat(13, 50, 7, 12)).resolves.toBe(prefix + "2");
  expect(count).toHaveBeenCalledWith([
    [prefix + "2", "messages"],
    [
      "metaPathList",
      "array-contains",
      { key: "REVIEW_SPECIAL_RESERVATION_REQUEST_ID", value: "13" },
    ],
    ["limit", 1],
  ]);
});
it("중복 또는 미확인인 경우 임의의 방을 열지 않는다", async () => {
  rooms
    .mockResolvedValueOnce({ docs: [room("1", 13), room("2", 13)] })
    .mockResolvedValueOnce({ docs: [] });
  await expect(findRefundChat(13, 50, 7, 12)).resolves.toBeNull();
  await expect(findRefundChat(13, 50, 7, 12)).resolves.toBeNull();
});
it("인증 실패 시 Firestore에 접근하지 않는다", async () => {
  session.mockRejectedValueOnce(new Error("session"));
  await expect(findRefundChat(13, 50, 7, 12)).rejects.toThrow("session");
  expect(rooms).not.toHaveBeenCalled();
});
