import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { useFaqChange } from "./faqs";

it.each([true, false])(
  "저장 성공 여부(%s)와 관계없이 필터별 FAQ 목록을 무효화한다",
  async (success) => {
    const client = new QueryClient();
    const keys = [
      ["faqs", { page: 1 }],
      ["faqs", { page: 2, target: "MODEL" }],
    ];
    keys.forEach((key) => client.setQueryData(key, []));
    client.setQueryData(["support-chat"], []);
    let mutate!: ReturnType<typeof useFaqChange>["mutateAsync"];
    function Harness() {
      mutate = useFaqChange().mutateAsync;
      return null;
    }
    renderToString(
      <QueryClientProvider client={client}>
        <Harness />
      </QueryClientProvider>,
    );
    const result = mutate(async () => {
      if (!success) throw new Error("conflict");
      return true;
    });
    if (success) await expect(result).resolves.toBe(true);
    else await expect(result).rejects.toThrow("conflict");
    keys.forEach((key) =>
      expect(client.getQueryState(key)?.isInvalidated).toBe(true),
    );
    expect(client.getQueryState(["support-chat"])?.isInvalidated).toBe(false);
    client.clear();
  },
);
