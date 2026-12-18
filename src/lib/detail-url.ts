"use client";
import { useSyncExternalStore } from "react";

const changed = "admin-detail-navigation";
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("popstate", listener);
  };
}
export function useDetailParams() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  return new URLSearchParams(search);
}
export function detailId(params: URLSearchParams, key: string) {
  const value = params.get(key);
  return value &&
    /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value))
    ? Number(value)
    : null;
}
export function updateDetail(params: Record<string, number | string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, String(value));
  }
  if (url.href === location.href) return;
  window.history.pushState(null, "", url);
  window.dispatchEvent(new Event(changed));
}
export function contentsTabId(params: URLSearchParams) {
  // 기본 탭 변경 전에 공유된 빠른/일반 상세 링크에는 tabId가 없다.
  return params.get("tabId") ?? (detailId(params, "postId") ? "0" : "7");
}

export function selectPost(
  postId: number | null,
  authorId: number | null = null,
) {
  updateDetail({
    tabId: contentsTabId(new URLSearchParams(location.search)),
    postId,
    authorId,
    commentId: null,
    answerId: null,
  });
}
