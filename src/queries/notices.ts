import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  notices,
  type Filters,
  type Notice,
  type NoticeDraft,
} from "@/apis/notices";
export function useNotices(filters: Filters) {
  return useQuery({
    queryKey: ["notices", filters],
    queryFn: () => notices.list(filters),
    staleTime: 0,
    refetchInterval: 60000,
  });
}
export function useNotice(id: number | null) {
  return useQuery({
    queryKey: ["notices", "detail", id],
    queryFn: () => notices.detail(id!),
    enabled: id !== null,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
export function useSaveNotice() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ["saveNotice"],
    mutationFn: ({
      draft,
      original,
    }: {
      draft: NoticeDraft;
      original?: Notice;
    }) => notices.save(draft, original),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: ["notices"],
        predicate: (q) => q.queryKey[1] !== "detail",
      }),
  });
}
