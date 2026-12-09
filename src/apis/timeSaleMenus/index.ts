import {
  PaginatedResponse,
  ServerPaginatedResponse,
  normalizePaginatedResponse,
} from "@/apis/types";
import {
  ITimeSaleMenu,
  DecisionStatus,
  MenuPriceVerification,
  CustomVerificationReason,
  VerificationStatus,
  TimeSaleMenuSearchType,
  TimeSaleMenuOrderBy,
  TimeSaleMenuTreatmentType,
} from "@/models/timeSaleMenus";

import { DEFAULT_PAGINATION } from "@/components/shared/common-pagination/contants";
import { fetcher } from "@/apis/core";

const BASE_URL = "/api/v1/admins/time-sale-menus";

export type GetTimeSaleMenusRequest = {
  priceVerificationStatus?: VerificationStatus;
  userId?: number;
  orderBy?: TimeSaleMenuOrderBy;
  createdAtStartKST?: string;
  createdAtEndKST?: string;
  reservationRequestAcceptedAtStartKST?: string;
  reservationRequestAcceptedAtEndKST?: string;
  treatmentTypes?: TimeSaleMenuTreatmentType[];
  searchType?: TimeSaleMenuSearchType;
  searchKeyword?: string;
  page?: number;
  size?: number;
};

export type GetTimeSaleMenusResponse = PaginatedResponse<ITimeSaleMenu>;

export type GetTimeSaleMenuByIdResponse = {
  data: ITimeSaleMenu;
};

export type PutTimeSaleMenuRequest = {
  timeSaleMenuId: number;
  name?: string;
  description?: string;
  naverReservationNotice?: string;
  naverReservationUrl?: string | null;
};

export type PutTimeSaleMenuResponse = {
  data: ITimeSaleMenu;
};

export const timeSaleMenuAPI = {
  getAll: async ({
    priceVerificationStatus,
    userId,
    orderBy,
    createdAtStartKST,
    createdAtEndKST,
    reservationRequestAcceptedAtStartKST,
    reservationRequestAcceptedAtEndKST,
    treatmentTypes,
    searchType,
    searchKeyword,
    page = DEFAULT_PAGINATION.page,
    size = DEFAULT_PAGINATION.size,
  }: GetTimeSaleMenusRequest): Promise<GetTimeSaleMenusResponse> => {
    const trimmedSearchKeyword = searchKeyword?.trim();
    const response = await fetcher<ServerPaginatedResponse<ITimeSaleMenu>>(
      BASE_URL,
      {
        query: {
          ...(userId !== undefined && { userId }),
          orderBy,
          priceVerificationStatus,
          createdAtStartKST: createdAtStartKST || undefined,
          createdAtEndKST: createdAtEndKST || undefined,
          reservationRequestAcceptedAtStartKST:
            reservationRequestAcceptedAtStartKST || undefined,
          reservationRequestAcceptedAtEndKST:
            reservationRequestAcceptedAtEndKST || undefined,
          "treatmentTypes[]": treatmentTypes,
          ...(trimmedSearchKeyword &&
            searchType && {
              searchType,
              searchKeyword: trimmedSearchKeyword,
            }),
          page,
          size,
        },
      },
    );

    return normalizePaginatedResponse(response);
  },

  getVerificationSummary: async () => {
    const response = await fetcher<{
      data: { pendingCount: number; oldestWaitingDays: number | null };
    }>(`${BASE_URL}/price-verification-summary`);
    return response.data;
  },

  decide: async ({
    id,
    status,
    submissionVersion,
    reasonCodeList,
    customReason,
  }: {
    id: number;
    status: DecisionStatus;
    submissionVersion: number;
    reasonCodeList: string[];
    customReason?: CustomVerificationReason;
  }) => {
    const response = await fetcher<{ data: MenuPriceVerification }>(
      `${BASE_URL}/${id}/price-verification-decisions`,
      {
        method: "POST",
        json: {
          status,
          submissionVersion,
          reasonCodeList,
          ...(reasonCodeList.includes("CUSTOM") &&
            customReason && {
              customReason: {
                title: customReason.title,
                ...(customReason.description && {
                  description: customReason.description,
                }),
              },
            }),
        },
      },
    );
    return response.data;
  },

  getById: async (timeSaleMenuId: number): Promise<ITimeSaleMenu> => {
    const response = await fetcher<GetTimeSaleMenuByIdResponse>(
      `${BASE_URL}/${timeSaleMenuId}`,
    );

    return response.data;
  },

  update: async ({
    timeSaleMenuId,
    ...body
  }: PutTimeSaleMenuRequest): Promise<ITimeSaleMenu> => {
    const response = await fetcher<PutTimeSaleMenuResponse>(
      `${BASE_URL}/${timeSaleMenuId}`,
      {
        method: "PUT",
        json: body,
      },
    );

    return response.data;
  },

  delete: async (timeSaleMenuId: number): Promise<void> =>
    fetcher<void>(`${BASE_URL}/${timeSaleMenuId}`, {
      method: "DELETE",
    }),
};
