// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { CommentLink } from "@/components/features/contents/comment-link";
import { detailId, selectPost, useDetailParams } from "./detail-url";

it("opens a linked reply after mount and restores the selection on browser back", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const scroll = vi.fn();
  function Detail() {
    const id = detailId(useDetailParams(), "postId");
    return id === 91 ? (
      <div
        id="comment-42"
        ref={(el) => {
          if (el) el.scrollIntoView = scroll;
        }}
      >
        <CommentLink id={42} />
      </div>
    ) : null;
  }
  try {
    history.replaceState(null, "", "/contents?tabId=5&postId=91&commentId=42");
    await act(async () => root.render(<Detail />));
    expect(scroll).toHaveBeenCalledOnce();
    expect(host.querySelector("a")?.search).toBe(location.search);
    await act(async () => selectPost(null));
    expect(location.search).toBe("?tabId=5");
    expect(host.querySelector("a")).toBeNull();
    await act(async () => {
      const back = new Promise((resolve) =>
        window.addEventListener("popstate", resolve, { once: true }),
      );
      history.back();
      await back;
    });
    expect(scroll).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
  }
});
