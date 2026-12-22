import { fetcher } from "@/apis/core";
export const targets = { ALL: "전체", MODEL: "고객", DESIGNER: "디자이너" };
export type Target = keyof typeof targets;
export type Block =
  | { type: "paragraph" | "heading" | "bullet"; text: string }
  | { type: "image"; imageURL: string };

export const serializeBlocks = (items: Block[]) =>
  items.map((b) =>
    b.type === "image"
      ? { type: b.type, imageURL: b.imageURL }
      : { type: b.type, text: b.text },
  );

export const uploadContentImage = async (file: File) => {
  const body = new FormData();
  body.append("file", file);
  const { data } = await fetcher<{ data?: { fileUri?: string } }>(
    "/api/v1/uploads/notices",
    { method: "POST", body },
  );
  const uri = data?.fileUri;
  if (!uri) throw new Error("업로드 경로가 없습니다.");
  const imageURL = uri.startsWith("https://")
    ? uri
    : "https://job-storage.meemong.com/" + uri.replace(/^\/+/, "");
  if (!/^https:\/\/\S+$/.test(imageURL) || imageURL.length > 2048)
    throw new Error("이미지 주소를 확인해 주세요.");
  return imageURL;
};
