import { useEffect, useRef } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { MdCloudUpload } from "react-icons/md";
import { BiScan } from "react-icons/bi";
import { FaDatabase } from "react-icons/fa";
import { LuFileSpreadsheet } from "react-icons/lu";
import { HiTemplate } from "react-icons/hi";
import Omr from '../assets/Auth/Omr.png';
import IBO from "../assets/App/IBO.png";

import routes from "../routes/routes";
import "./auth.css";

const AuthLayout = () => {
  const mainContent = useRef(null);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    if (mainContent.current) {
      mainContent.current.scrollTop = 0;
    }
  }, [location]);

  // Generate auth routes
  const getRoutes = () =>
    routes.filter((route) => route.layout === "/auth").map((route, index) => (
      <Route key={index} path={route.path} element={<route.component />} />
    ));

  return (
    <div
      className="min-h-screen w-full bg-[#f0f6ff] flex items-center justify-center p-4 sm:p-6 lg:p-12 font-['Outfit',sans-serif]"
      ref={mainContent}
    >
      <div className="w-full max-w-310 mx-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16">

          {/* Left Section - Visible only on Desktop */}
          <div className="hidden lg:flex w-full lg:w-[55%] flex-col items-start justify-start text-left pl-0 ml-0">
            {/* Logo */}
            <div className="w-full flex justify-start items-start -ml-8">
              <img src={IBO} alt="IBO Logo" className="h-30 w-auto object-contain object-left" />
            </div>

            {/* Subtitle with Accent Line */}
            <div className="mb-7 max-w-md w-full">
              <p className="text-[#5b6b7c] text-base font-normal leading-relaxed text-left">
                Upload OMR sheets, finalize data, and generate results with confidence.
              </p>
              <div className="w-16 h-1 bg-[#2563eb] rounded-full mt-3"></div>
            </div>

            {/* 5 Icons Row */}
            <div className="flex items-start justify-between w-full max-w-lg mb-12">
              {[
                { icon: <MdCloudUpload className="text-xl" />, label: "Image Upload" },
                { icon: <BiScan className="text-xl" />, label: "OMR Scanning" },
                { icon: <FaDatabase className="text-xl" />, label: "Data Finalization" },
                { icon: <LuFileSpreadsheet className="text-xl" />, label: "Result Generation" },
                { icon: <HiTemplate className="text-xl" />, label: "Template Design" }
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col items-center text-center w-20">
                  <div className="w-12 h-12 rounded-full bg-white text-[#2563eb] shadow-sm flex items-center justify-center mb-2 border border-slate-100">
                    {item.icon}
                  </div>
                  <span className="text-[#2b3674] font-semibold text-[12px] leading-tight tracking-wide">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Graphic Illustration */}
            <div className="w-full max-w-lg mx-auto lg:mx-0 flex justify-start">
              <img src={Omr} alt="OMR Dashboard Presentation" className="w-full h-auto object-contain" />
            </div>
          </div>

          {/* Right Section (Auth Card Form Container + Mobile/Tablet Logo) */}
          <div className="w-full lg:w-[45%] max-w-120 mx-auto lg:mx-0 flex flex-col items-center lg:items-start">
            
            {/* Logo displayed only on Tablet & Mobile view (< lg) */}
            <div className=" lg:hidden w-full flex justify-center">
              <img src={IBO} alt="IBO Logo" className="h-28 w-auto object-contain" />
            </div>

            <div className="w-full">
              <Routes>
                {getRoutes()}
                <Route path="*" element={<Navigate to="/auth/login" replace />} />
              </Routes>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AuthLayout;