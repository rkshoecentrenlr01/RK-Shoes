"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { fetchSiteData } from "@/services/adminService";
import { CelebrationPoster, SiteAnnouncement } from "@/types/catalog";

interface SiteDataContextValue {
  announcement: SiteAnnouncement;
  posters: CelebrationPoster[];
  refreshSiteData: () => void;
}

const SiteDataContext = createContext<SiteDataContextValue>({
  announcement: { text: "", enabled: false },
  posters: [],
  refreshSiteData: () => {},
});

/**
 * Single shared /api/site fetch for both RunningAnnouncement & CelebrationBanner
 * (eliminates duplicate API calls on initial page load).
 */
export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [announcement, setAnnouncement] = useState<SiteAnnouncement>({
    text: "",
    enabled: false,
  });
  const [posters, setPosters] = useState<CelebrationPoster[]>([]);

  const refreshSiteData = useCallback(() => {
    fetchSiteData()
      .then((data) => {
        setAnnouncement(data.announcement);
        setPosters(data.posters);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSiteData();
    const onUpdated = () => refreshSiteData();
    window.addEventListener("rk-site-updated", onUpdated);
    return () => window.removeEventListener("rk-site-updated", onUpdated);
  }, [refreshSiteData]);

  return (
    <SiteDataContext.Provider
      value={{ announcement, posters, refreshSiteData }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
