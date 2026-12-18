"use client";
import { contentsTabId, useDetailParams, updateDetail } from "@/lib/detail-url";

import React, { createContext, useContext } from "react";

interface ContentsContextType {
  tabId: string;
  setTabId: (id: string) => void;
}

const ContentsContext = createContext<ContentsContextType | undefined>(
  undefined,
);

export function ContentsProvider({ children }: { children: React.ReactNode }) {
  const tabId = contentsTabId(useDetailParams());
  const setTabId = (id: string) =>
    updateDetail({
      tabId: id,
      postId: null,
      authorId: null,
      commentId: null,
      answerId: null,
    });

  return (
    <ContentsContext.Provider value={{ tabId, setTabId }}>
      {children}
    </ContentsContext.Provider>
  );
}

export function useContentsContext(): ContentsContextType {
  const context = useContext(ContentsContext);
  if (!context) {
    throw new Error(
      "useContentsContext must be used within a ContentsProvider",
    );
  }
  return context;
}
