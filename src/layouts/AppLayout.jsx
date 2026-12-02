import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar/Navbar.jsx";
import Sidebar from "../components/Sidebar/Sidebar";
import TabletSidebar from "../components/Sidebar/TabletSidebar";

import routes from "../routes/routes.jsx";
import backgroundImage from '../assets/Auth/AuthBack.png';
import ProtectedRoute from "../routes/ProtectedRoute";

const AppLayout = (props) => {
    const [isTabCollapsed, setIsTabCollapsed] = useState(true);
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
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsTabCollapsed(true);
    }, [location]);

    // Check routes access or not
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
            <div className="flex max-h-screen w-screen relative overflow-x-hidden bg-cover bg-center"
                style={{ backgroundImage: `url(${backgroundImage})` }}>
                {/* Desktop Sidebar */}
                <div className="hidden lg:block shrink-0">
                    <Sidebar {...props} routes={routes} />
                </div>

                {/* Tablet/Mobile Drawer Sidebar */}
                <div className="block lg:hidden fixed top-0 h-screen z-1050 bg-white/95 shadow-[4px_0_25px_rgba(0,0,0,0.15)] transition-[left] duration-300 ease-in-out"
                    style={{ left: isTabCollapsed ? "-320px" : "0px" }}>
                    <TabletSidebar routes={routes} isTabCollapsed={isTabCollapsed} setIsTabCollapsed={setIsTabCollapsed} />
                </div>

                {/* Backdrop overlay */}
                {!isTabCollapsed && (
                    <div className="block lg:hidden fixed top-0 left-0 w-screen h-screen bg-black/40 z-1040 backdrop-blur-[2px]"
                        onClick={() => setIsTabCollapsed(true)} />
                )}

                {/* Right Main Content Wrapper */}
                <div className={`flex-1 flex flex-col min-h-screen overflow-y-auto ${isTablet ? "mx-4" : "mr-4"}`}
                    ref={mainContent}>
                    <Navbar
                        {...props}
                        brandText={getBrandText()}
                        isTabCollapsed={isTabCollapsed}
                        setIsTabCollapsed={setIsTabCollapsed}
                    />

                    <div className="pb-4 h-[calc(100vh-64px)] bg-white px-6 mb-4 overflow-y-auto scrollbar-none rounded-b-[20px]" >
                        <Routes>
                            {getRoutes()}
                            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
                        </Routes>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AppLayout;