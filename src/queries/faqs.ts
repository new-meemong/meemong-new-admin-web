import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { faqs, Filters } from "@/apis/faqs";

export function useFaqList(filters: Filters) {
  return useQuery({
    queryKey: ["faqs", filters],
    queryFn: () => faqs.list(filters),
    staleTime: 0,
  });
}
export function useFaqDetail(id: number | null) {
  return useQuery({
    queryKey: ["faqs", "detail", id],
    queryFn: () => faqs.detail(id!),
    enabled: id !== null,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
export function useFaqChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: ["faqs"] });
    },
  });
}
export function useFaqUpload() {
  return useMutation({ mutationFn: faqs.upload });
}
