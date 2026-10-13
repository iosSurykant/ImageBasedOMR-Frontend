import React, { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import AdminNavbar from "components/Navbars/AdminNavbar";
import Sidebar from "components/Sidebar/Sidebar";
import TabletSidebar from "components/Sidebar/TabletSidebar";

import routes from "../config/routes";
import backgroundImage from '../assets/Auth/AuthBack.png';
import { TroubleshootRounded } from "@mui/icons-material";
import ProtectedRoute from "config/ProtectedRoute";

const AppLayout = (props) => {
  const [isTabCollapsed, setIsTabCollapsed] = useState(TroubleshootRounded);
  const mainContent = useRef(null);
  const location = useLocation();

  const [isTablet, setIsTablet] = useState(window.innerWidth < 992);

  useEffect(() => {
    const handleResize = () => {
      setIsTablet(window.innerWidth < 992);
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);


  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    if (mainContent.current) {
      mainContent.current.scrollTop = 0;
    }
    setIsTabCollapsed(true);
  }, [location]);

  // hERE WE CHECK routes access or not
  const getRoutes = () => routes?.filter((route) => route.layout?.trim() === "/app").map((route, index) => (
    <Route key={index} path={route.path?.trim()}
      element={
        <ProtectedRoute allowedRoles={route.roles || []}>
          <route.component />
        </ProtectedRoute>
      }
    />
  ));

  const getBrandText = () => {
    const currentRoute = routes.find(
      (route) => route.layout?.trim() === "/app" && location.pathname.startsWith(route.layout?.trim() + route.path?.trim()));
    return currentRoute?.name || "Dashboard";
  };

  return (
    <>
      <div className="d-flex h-100 position-relative"
        style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center', minHeight: '100vh', width: '100vw', overflowX: 'hidden' }}>
        <div className="d-none d-lg-block">
          <Sidebar {...props} routes={routes} />
        </div>

        {/* Ye component screen ke upar float karega */}
        <div className="d-block d-lg-none"
          style={{ position: "fixed", top: 0, left: isTabCollapsed ? "-320px" : "0px", zIndex: 1050, backgroundColor: "rgba(255, 255, 255, 0.95)", boxShadow: "4px 0 25px rgba(0,0,0,0.15)", transition: "left 0.3s cubic-bezier(0.4, 0, 0.2, 1)", height: "100vh" }}        >
          <TabletSidebar routes={routes} isTabCollapsed={isTabCollapsed} setIsTabCollapsed={setIsTabCollapsed} />
        </div>

        {/* Backdrop overlay */}
        {!isTabCollapsed && (
          <div className="d-block d-lg-none"
            onClick={() => setIsTabCollapsed(true)}
            style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", backgroundColor: "rgba(0, 0, 0, 0.4)", zIndex: 1040, backdropFilter: "blur(2px)" }} />
        )}

        {/* Iska layout hamesha stable rahega */}
        <div className={`flex-grow-1 d-flex flex-column ${isTablet ? "mx-4" : "mr-4"}`}
          ref={mainContent}
          style={{ minHeight: '100vh', overflowY: 'auto', }} >
          <AdminNavbar
            {...props}
            brandText={getBrandText()}
            isTabCollapsed={isTabCollapsed}
            setIsTabCollapsed={setIsTabCollapsed}
          />

          <div className=" pb-4 h-100 bg-white px-4 mb-4" style={{ overflowY: "auto", height: "calc(100vh - 64px)", scrollbarWidth: "none", borderBottomLeftRadius: "20px", borderBottomRightRadius: "20px" }}>
            <Routes>
              {getRoutes()}
              <Route path="*" element={<Navigate to="/app/index" replace />} />
            </Routes>
          </div>
        </div>
      </div>
    </>
  );
};

export default AppLayout;