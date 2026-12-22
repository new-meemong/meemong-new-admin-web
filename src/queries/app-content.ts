import { useMutation } from "@tanstack/react-query";
import { uploadContentImage } from "@/apis/app-content";
export function useContentUpload() {
  return useMutation({
    mutationKey: ["uploadContentImage"],
    mutationFn: uploadContentImage,
  });
}
