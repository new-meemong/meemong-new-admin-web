import { fetcher } from "@/apis/core";
import {
  PaginatedResponse,
  ServerPaginatedResponse,
  normalizePaginatedResponse,
} from "@/apis/types";
import { SearchType } from "@/models/common";
import { DEFAULT_PAGINATION } from "@/components/shared/common-pagination/contants";
import {
  IJobPosting,
  IJobPostingForm,
  JobPostingRoleType,
} from "@/models/jobPostings";

const BASE_URL = "/api/v1/admins/job-postings";

export type GetJobPostingsRequest = {
  userId?: number;
  storeName?: string;
  role?: JobPostingRoleType;
  searchType?: SearchType;
  searchKeyword?: string;
  page?: number;
  size?: number;
};
export type GetJobPostingsResponse = PaginatedResponse<IJobPosting>;

export type GetJobPostingByIdResponse = IJobPostingForm;

export type GetJobPostingsByUserIdResponse = {
  totalCount: number;
  content: IJobPostingForm[];
};

export type DeleteJobPostingResponse = {
  success: boolean;
};

export const jobPostingAPI = {
  getAll: async ({
    userId,
    storeName,
    role,
    searchKeyword,
    searchType,
    page = DEFAULT_PAGINATION.page,
    size = DEFAULT_PAGINATION.size,
  }: GetJobPostingsRequest) => {
    const response = await fetcher<ServerPaginatedResponse<IJobPosting>>(
      BASE_URL,
      {
        query: {
          ...(userId !== undefined && { userId }),
          ...(storeName && { storeName }),
          ...(role && { role }),
          ...(searchKeyword && searchType && { searchKeyword, searchType }),
          page,
          size,
        },
      },
    );

    return normalizePaginatedResponse(response);
  },
  getById: async (jobPostingId?: number) => {
    const response = await fetcher<{ data: IJobPostingForm }>(
      `${BASE_URL}/${jobPostingId}`,
    );

    return response.data;
  },
  getAllByUserId: async (userId?: number) => {
    const response = await fetcher<ServerPaginatedResponse<IJobPostingForm>>(
      `${BASE_URL}/user/${userId}`,
    );

    return normalizePaginatedResponse(response);
  },
  delete: async (jobPostingId?: number) => {
    const response = await fetcher<DeleteJobPostingResponse>(
      `${BASE_URL}/${jobPostingId}`,
      {
        method: "DELETE",
      },
    );
    return response;
  },
};
