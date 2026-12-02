/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const ScanContext = createContext(null);

export const ScanProvider = ({ children }) => {
  const [isLiveScanning, setIsLiveScanning] = useState(false);
  const [isPausedContext, setIsPausedContext] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const [isCollapsed, setIsCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 992
  );

  useEffect(() => {
    const handleResize = () => {
      setIsCollapsed(window.innerWidth < 992);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <ScanContext.Provider
      value={{
        isLiveScanning,
        setIsLiveScanning,
        isPausedContext,
        setIsPausedContext,
        isStarting,
        setIsStarting,
        isCollapsed,
        setIsCollapsed,
      }}
    >
      {children}
    </ScanContext.Provider>
  );
};

export const useScan = () => {
  const context = useContext(ScanContext);

  if (!context) {
    throw new Error("useScan must be used within a ScanProvider");
  }

  return context;
};
