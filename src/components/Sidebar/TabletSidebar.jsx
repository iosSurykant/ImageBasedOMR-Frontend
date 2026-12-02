/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { MdLogout } from "react-icons/md";
import { IoClose } from "react-icons/io5";
import { FaChevronDown, FaChevronRight } from "react-icons/fa";
import { toast } from "react-hot-toast";
import { useScan } from "../../context/ScanningContext";
import { logout } from "../../services/api/userService";
import { GoDotFill } from "react-icons/go";
import IBO from "../../assets/App/IBO.png";
import AuthBack from "../../assets/Auth/AuthBack.png";

const TabletSidebar = ({ routes = [], setIsTabCollapsed, isTabCollapsed }) => {
  const { isLiveScanning } = useScan();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState({ "Template Manager": true });

  // 1. Get user role from local storage safely
  let userRole = "";
  try {
    userRole = JSON.parse(localStorage.getItem("userData") || "{}").role || "";
  } catch (error) {
    console.error("Error parsing user data:", error);
  }

  // 2. Filter routes based on permissions and sidebar visibility
  const visibleRoutes = routes.filter(
    (r) => r.showInSidebar && (!r.roles?.length || r.roles.includes(userRole))
  );

  // 3. Organize routes into individual menus and groups with sub-items
  const menus = [];
  const groups = new Map();

  visibleRoutes.forEach((r) => {
    if (!r.parent) {
      menus.push(r);
    } else {
      if (!groups.has(r.parent)) {
        const group = { name: r.parent, icon: r.icon || "▪️", children: [] };
        groups.set(r.parent, group);
        menus.push(group);
      }
      groups.get(r.parent).children.push(r);
    }
  });

  const getFullPath = (r) => `${r.layout}${r.path}`;
  const checkActive = (r) =>
    location.pathname === getFullPath(r) ||
    location.pathname.startsWith(getFullPath(r) + "/");

  // Keep Template Manager expanded if a child route is active
  useEffect(() => {
    const templateMenu = menus.find((m) => m.name === "Template Manager");
    if (templateMenu?.children.some(checkActive)) {
      setExpanded((prev) => ({ ...prev, "Template Manager": true }));
    }
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Prevent navigation if scanning is active
  const handleNavigation = (e) => {
    if (isLiveScanning) return e.preventDefault();
    setIsTabCollapsed(true);
  };

  // Handle user logout flow
  const handleLogout = async () => {
    if (isLiveScanning) {
      // react-hot-toast has no toast.warning(), so use the base toast with an icon
      return toast("Cannot logout while scanning is in progress.", { icon: "⚠️" });
    }
    if (!window.confirm("Are you sure you want to logout?")) return;

    try {
      const res = await logout();
      if (!res?.state) return toast.error(res?.message || "Logout failed");
      localStorage.clear();
      toast.success("Logged out successfully");
      navigate("/auth/login");
    } catch (e) {
      toast.error(e?.response?.data?.message || e?.message || "Something went wrong");
    }
  };

  const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-blue-500";

  // Helper to render individual navigation links
  const renderNavLink = (routeItem, isChild = false) => {
    const fullPath = getFullPath(routeItem);
    const active = checkActive(routeItem);

    return (
      <NavLink
        key={fullPath}
        to={fullPath}
        end
        onClick={handleNavigation}
        className={({ isActive }) => {
          const on = isActive || active;
          return `flex items-center whitespace-nowrap rounded-full tracking-[.5px] no-underline transition-all duration-200 ease-in-out ${focusRing} ${
            isChild ? "ml-3 w-[calc(100%-12px)] py-2 pl-7 pr-3 text-[.9rem]" : "w-full px-3 py-2 text-[.95rem]"
          } ${
            on
              ? "bg-linear-to-r from-[#1047D5] to-[#3969FE] font-semibold text-white shadow-lg shadow-blue-600/30"
              : "bg-transparent font-medium text-slate-700 hover:translate-x-1 hover:bg-white/80 hover:text-[#1047D5]"
          } ${isLiveScanning ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`;
        }}
      >
        {isChild ? (
          <span className={`min-w-[22px] text-[1rem] ${active ? "text-white/90" : "text-slate-300"}`}>
            <GoDotFill />
          </span>
        ) : (
          <span className={`grid size-8 min-w-8 place-items-center rounded-xl text-[17px] transition-colors ${active ? "bg-white/20 text-white" : "bg-white/70 text-slate-600 shadow-sm"}`}>
            {routeItem.icon}
          </span>
        )}
        <span className={isChild ? "pl-3" : "pl-3.5"}>{routeItem.name}</span>
      </NavLink>
    );
  };

  return (
    <div
      style={{
        backgroundImage: `url(${AuthBack})`,
        backgroundSize: "auto 115%",
        backgroundPosition: "left bottom",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
      className="relative z-10 flex h-screen w-[280px] flex-col overflow-y-auto border-r border-slate-100 bg-[#EEF2FF] px-3 py-4 font-['outfit'] text-gray-900 shadow-[8px_0_30px_-12px_rgba(15,23,42,0.15)]"
    >
      {/* Background Glow Effect */}
      <div
        className="pointer-events-none absolute left-1/2 top-[20%] h-[280px] w-[290px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(143,169,255,.35)] blur-[30px]"
      />

      {/* Sidebar Header: logo image + close button */}
      <div className="relative z-10 mb-4 mt-0 flex h-[70px] items-center justify-between pr-1">
        <img
          src={IBO}
          alt="Image-Based OMR Logo"
          className="h-[90px] w-auto object-contain"
        />
        <button
          type="button"
          aria-label="Close sidebar"
          className={`flex size-9 cursor-pointer items-center justify-center rounded-xl border-0 bg-transparent p-1 shadow-none transition duration-200 ease-in-out hover:rotate-90 hover:bg-slate-100 ${focusRing}`}
          onClick={() => setIsTabCollapsed(!isTabCollapsed)}
        >
          <IoClose size={24} color="#333" />
        </button>
      </div>

      {/* Navigation Menu List */}
      <p className="relative z-10 m-0 mb-2 pl-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Menu</p>
      {isLiveScanning && (
        <div role="status" className="relative z-10 mb-2 flex w-full items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
          </span>
          Scanning in progress
        </div>
      )}
      <ul className="nav relative z-10 m-0 flex w-full grow list-none flex-col gap-[.7rem] p-0">
        {menus.map((menuItem, index) => {
          // If menu has no children, render a standard link
          if (!menuItem.children?.length) {
            return (
              <li key={getFullPath(menuItem) || index} className="w-full">
                {renderNavLink(menuItem)}
              </li>
            );
          }

          // If menu has children, render dropdown accordion
          const isMenuExpanded = expanded[menuItem.name] ?? false;
          const hasActiveChild = menuItem.children.some(checkActive);

          return (
            <li key={menuItem.name} className="w-full">
              <button
                type="button"
                disabled={isLiveScanning}
                aria-expanded={isMenuExpanded}
                className={`relative z-10 flex w-full items-center whitespace-nowrap rounded-full border-0 px-3 py-2 text-left tracking-[.5px] no-underline transition-all duration-200 ease-in-out ${focusRing} ${
                  hasActiveChild
                    ? "bg-white font-semibold text-[#1047D5] shadow-[0_8px_20px_-12px_rgba(16,71,213,0.45)] ring-1 ring-blue-100"
                    : "bg-transparent font-medium text-slate-700 hover:translate-x-1 hover:bg-white/80 hover:text-[#1047D5]"
                } ${isLiveScanning ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [menuItem.name]: !isMenuExpanded }))
                }
              >
                <span className={`grid size-8 min-w-8 place-items-center rounded-xl text-[17px] transition-colors ${hasActiveChild ? "bg-blue-50 text-[#1047D5]" : "bg-white/70 text-slate-600 shadow-sm"}`}>
                  {menuItem.icon}
                </span>
                <span className="flex-1 pl-3.5">{menuItem.name}</span>
                <span className="text-slate-500">
                  {isMenuExpanded ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
                </span>
              </button>

              {/* Child Items */}
              {isMenuExpanded && (
                <ul className="nav m-0 mt-2 flex list-none flex-col gap-[.35rem] p-0">
                  {menuItem.children.map((childRoute) => (
                    <li key={getFullPath(childRoute)} className="w-full">
                      {renderNavLink(childRoute, true)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {/* Logout Button */}
      <div aria-hidden className="relative z-10 mb-2 mt-3 h-px w-[220px] bg-linear-to-r from-transparent via-slate-300/70 to-transparent" />
      <button
        type="button"
        onClick={handleLogout}
        className={`relative z-10 flex w-[220px] items-center rounded-full border-0 bg-transparent px-3 py-2 text-[16px] transition duration-200 ${focusRing} ${
          isLiveScanning ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-rose-50"
        }`}
      >
        <span className="mr-3 grid size-8 place-items-center rounded-xl bg-rose-100">
          <MdLogout size={18} color="red" />
        </span>
        <span className="font-semibold text-red-600">Logout</span>
      </button>
    </div>
  );
};

export default TabletSidebar;