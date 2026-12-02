import type { UserDesignerInfo, UserModelInfo } from "./user-profile";
import type { SearchType } from "@/models/common";

export type UserSearchType = SearchType | "STORE_RESERVATION_NOTICE" | "STORE_NAME";

export type UserRoleType = 1 | 2 | 3 | 4; // 유저 타입
export type UserListRoleType = 1 | 2; // 유저 목록 조회용 타입

export type BlockType = "0" | "1" | "2"; // 0: 전체, 1: 차단, 2: 탈퇴

export type LoginType = "APPLE" | "KAKAO" | "GOOGLE";

export type BlockInfoType = {
  isBlocked: boolean;
  blockedAt: string;
  description: string;
};

export type UserPhotoType = {
  id: number | string;
  s3Path: string | null;
  fileType: string | null;
  source: "UserFiles" | "BeautyApplicationImages" | "Users";
  sourceId?: number;
  beautyApplicationId?: number;
  deleteUrl: string;
};

export type UserBrandInfoType = {
  id: number;
  name: string;
  code: string;
};

export interface IUser {
  id: number;
  role: UserRoleType; // 유형
  displayName: string; // 닉네임
  createdAt: string; // 가입일
  recentLoginTime: string | null; // 최근 접속일 (앱정렬)
  recentRealLoginTime: string | null; // 최근 접속일 (실제)
  isWithdraw?: boolean; // 탈퇴여부
  isBlocked?: boolean; // 차단여부
  profilePictureURL: string; // 프로필 사진
  cacheProfilePictureURL?: string | null; // 캐시된 프로필 사진
  isBreakTime: boolean; // 휴식 시간 여부
  isRecommended: boolean; // 추천 여부
  brandId?: number;
  Brand?: UserBrandInfoType;
}

export type UserListItem = IUser & { companyName: string | null };

export interface IUserForm extends IUser {
  sex?: string | null;
  snsInfoList?: { id: number; type: string; value: string }[];
  modelInfo?: UserModelInfo | null;
  designerInfo?: UserDesignerInfo | null;
  isWithdraw: boolean;
  isBlocked: boolean;
  name: string; // 이름
  loginType: LoginType; // 가입형태
  profilePictureURL: string; // 프로필 url
  address?: string | null; // 역할별 프로필 지역
  phone: string; // 전화번호
  email: string; // 이메일
  description: string; // 소개
  userPhotos: UserPhotoType[]; // 사진 정보 목록
}

export interface IUserBlockInfo {
  isBlocked: boolean;
  description: string;
  createdAt: string;
}
