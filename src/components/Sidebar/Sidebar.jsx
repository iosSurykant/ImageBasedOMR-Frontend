/* eslint-disable react-hooks/set-state-in-effect */

import { useScan } from "../../context/ScanningContext";
import React, { useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { GoDotFill, GoSidebarExpand } from "react-icons/go";
import { MdLogout } from "react-icons/md";
import { logout } from "../../services/api/userService";
import { toast } from "react-hot-toast";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import IBO from "../../assets/App/IBO.png";
import { LogoutModal } from "../common/Delete&Submit";

const Sidebar = ({ routes }) => {
  const { isCollapsed, setIsCollapsed, isLiveScanning } = useScan();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [glowStyle, setGlowStyle] = useState({
    top: 120,
    opacity: 1,
  });

  const [expandedMenus, setExpandedMenus] = useState({
    "Template Manager": true,
  });

  const navigate = useNavigate();
  const location = useLocation();

  // Expand Template Manager when one of its routes is active.
  useEffect(() => {
    const isTemplateRoute =
      location.pathname.startsWith("/app/template") ||
      location.pathname.startsWith("/app/pre-design") ||
      location.pathname.startsWith("/app/custom-design");

    if (isTemplateRoute) {
      setExpandedMenus((prev) => ({
        ...prev,
        "Template Manager": true,
      }));
    }
  }, [location.pathname]);

  // Get logged-in user's role.
  const getUserRole = () => {
    try {
      const userData = localStorage.getItem("userData");

      if (userData) {
        const parsed = JSON.parse(userData);
        return parsed.role || "";
      }
    } catch (error) {
      console.error("Error parsing userData from localStorage:", error);
    }

    return "";
  };

  const userRole = getUserRole();

  // Filter sidebar routes by visibility and user role.
  const visibleRoutes = routes.filter(
    (route) =>
      route.showInSidebar === true &&
      (!route.roles ||
        route.roles.length === 0 ||
        route.roles.includes(userRole)),
  );

  // Group child routes under their parent menu.
  const renderNavLinks = [];
  const parentGroups = new Map();

  visibleRoutes.forEach((route) => {
    if (!route.parent) {
      renderNavLinks.push(route);
      return;
    }

    if (!parentGroups.has(route.parent)) {
      const parentItem = {
        name: route.parent,
        icon: route.icon || "▪️",
        children: [],
      };

      parentGroups.set(route.parent, parentItem);
      renderNavLinks.push(parentItem);
    }

    parentGroups.get(route.parent).children.push(route);
  });

  // Move the glow to the center of a navigation item.
  const moveGlowToElement = useCallback(
    (element) => {
      if (isLiveScanning || !element) return;

      const sidebar = element.closest("[data-sidebar='desktop']");

      if (!sidebar) return;

      const sidebarRect = sidebar.getBoundingClientRect();
      const itemRect = element.getBoundingClientRect();

      const itemCenter = itemRect.top - sidebarRect.top + itemRect.height / 2;

      setGlowStyle({
        top: itemCenter - 45,
        opacity: 1,
      });
    },
    [isLiveScanning],
  );

  // Keep the glow visible on the active route when not hovering.
  const snapToActive = useCallback(() => {
    if (isLiveScanning) return;

    const sidebar = document.querySelector("[data-sidebar='desktop']");

    if (!sidebar) return;

    // Prefer the active route, including nested routes.
    let activeItem = sidebar.querySelector("a[data-active='true']");

    // Fallback to React Router's active-link attribute.
    if (!activeItem) {
      activeItem = sidebar.querySelector("a[aria-current='page']");
    }

    // When a submenu is collapsed, show the glow on its active parent.
    if (!activeItem) {
      activeItem = sidebar.querySelector("button[data-active='true']");
    }

    // Keep a visible glow even when the current route has no match.
    if (!activeItem) {
      activeItem = sidebar.querySelector("[data-glow-target='true']");
    }

    if (activeItem) {
      moveGlowToElement(activeItem);
    } else {
      setGlowStyle((prev) => ({
        ...prev,
        opacity: 1,
      }));
    }
  }, [isLiveScanning, moveGlowToElement]);

  // Responsive sidebar collapse behavior.
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 992) {
        setIsCollapsed(true);
      } else {
        setIsCollapsed(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [setIsCollapsed]);

  // Close expanded menus when the sidebar is collapsed.
  useEffect(() => {
    if (isCollapsed) {
      setExpandedMenus({});
    }
  }, [isCollapsed]);

  // Reposition the glow after route, layout, or submenu changes.
  useEffect(() => {
    snapToActive();
  }, [location.pathname, isCollapsed, expandedMenus, snapToActive]);

  // Keep the glow correctly positioned when the window changes size.
  useEffect(() => {
    window.addEventListener("resize", snapToActive);

    return () => {
      window.removeEventListener("resize", snapToActive);
    };
  }, [snapToActive]);

  // Logout.
  const handleLogOut = async () => {
    try {
      setIsLoggingOut(true);
      const res = await logout();

      if (res?.state) {
        localStorage.clear();
        toast.success("Logged out successfully");
        navigate("/auth/login");
      } else {
        toast.error(res?.message || "Logout failed");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong",
      );
    } finally {
      // without this the modal stays stuck on "loading" after a failed logout
      setIsLoggingOut(false);
    }
  };

  const navLinkClass = (isActive, isChild = false, soft = false) =>
    `relative z-10 flex shrink-0 items-center overflow-hidden whitespace-nowrap
    group rounded-full px-3 py-2 text-left no-underline outline-none
    transition-all duration-300 ease-in-out
    focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1
    ${
      isActive
        ? soft
          ? "bg-white font-semibold text-[#1047D5] shadow-[0_8px_20px_-12px_rgba(16,71,213,0.45)] ring-1 ring-blue-100"
          : `bg-linear-to-r from-[#1047D5] to-[#3969FE] font-semibold text-white shadow-lg shadow-blue-600/30 ${
              isCollapsed || isChild
                ? ""
                : "after:absolute after:right-3.5 after:top-1/2 after:size-1.5 after:-translate-y-1/2 after:rounded-full after:bg-white/80 after:content-['']"
            }`
        : "bg-transparent font-medium text-slate-700 hover:bg-white/75 hover:text-[#1047D5] hover:shadow-sm"
    }
    ${
      isLiveScanning
        ? "pointer-events-none cursor-not-allowed opacity-60"
        : "cursor-pointer opacity-100"
    }
    ${
      isCollapsed
        ? "w-[60px] justify-center"
        : isChild
          ? "w-full justify-start"
          : "w-[220px] justify-start"
    }`;

  const labelClass =
    "min-w-0 truncate pl-3 transition-all duration-300 ease-in-out";

  // Every icon sits in a small rounded tile that follows the state of its pill.
  const iconClass = (active, soft = false) =>
    `grid size-8 min-w-8 shrink-0 place-items-center rounded-xl text-[17px] transition-colors duration-300 ${
      active
        ? soft
          ? "bg-blue-50 text-[#1047D5]"
          : "bg-white/20 text-white"
        : "bg-white/70 text-slate-600 shadow-sm group-hover:bg-blue-50 group-hover:text-[#1047D5]"
    }`;

  return (
    
    <aside
      data-sidebar="desktop"
      className={`relative hidden h-screen shrink-0 flex-col
      overflow-x-hidden py-4 pl-3 font-['Outfit',sans-serif]
      tracking-wide transition-[width] duration-300 ease-in-out
      lg:flex ${isCollapsed ? "w-22.5" : "w-65"}`}
      onMouseLeave={snapToActive}
    >
      {/* Logo and Toggle */}
      <div
        className={`mb-1 mt-0 flex h-[70px] w-full flex-col justify-center transition-all duration-300 ${
          isCollapsed ? "items-center gap-1" : "items-start"
        }`}
      >
        <div
          className={`flex w-full items-center ${
            isCollapsed ? "justify-center" : "justify-between pr-[15px]"
          }`}
        >
          <img
            src={IBO}
            alt="Image-Based OMR Logo"
           className="h-[90px] w-auto object-contain transition-all duration-300"
          />

          {!isCollapsed && (
            <button
              type="button"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-transparent text-slate-800 outline-none transition hover:bg-white/80 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Collapse sidebar"
              onClick={() => {
                if (window.innerWidth >= 992) {
                  setIsCollapsed(!isCollapsed);
                }
              }}
            >
              <GoSidebarExpand className="h-[22px] w-[22px]" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <button
            type="button"
            className="mr-3 grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-transparent text-slate-800 outline-none transition hover:bg-white/80 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="Expand sidebar"
            onClick={() => {
              if (window.innerWidth >= 992) {
                setIsCollapsed(!isCollapsed);
              }
            }}
          >
            <GoSidebarExpand className="h-5.5 w-5.5 rotate-180" />
          </button>
        )}
      </div>

      <div
        aria-hidden
        className="relative z-10 mb-3 h-px w-[calc(100%-12px)] bg-linear-to-r from-transparent via-slate-300/70 to-transparent"
      />

      {/* Always-visible moving glow */}
      <div
        className="pointer-events-none absolute left-3.75 z-0 h-22.5 rounded-full bg-[#8FA9FF]/70 blur-[60px] transition-[top,width,opacity] duration-300 ease-in-out"
        style={{
          top: glowStyle.top,
          width: isCollapsed ? "60px" : "240px",
          opacity: glowStyle.opacity,
        }}
      />

      {/* Navigation */}
      <nav
        className="relative mt-5 z-10 flex min-h-0 w-full flex-1 flex-col"
        aria-label="Main navigation"
      >
        {isLiveScanning && (
          <div
            role="status"
            className={`mb-2 flex items-center gap-2 rounded-full bg-amber-50 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 ${
              isCollapsed ? "w-[60px] justify-center" : "w-[220px] px-3"
            }`}
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
            </span>
            {!isCollapsed && "Scanning in progress"}
          </div>
        )}

        <ul className="m-0 flex w-full list-none flex-1 flex-col items-start gap-[0.7rem] overflow-x-hidden overflow-y-auto p-0">
          {renderNavLinks.map((item, index) => {
            const hasChildren = item.children?.length > 0;

            const isParentActive =
              hasChildren &&
              item.children.some((child) => {
                const childPath = child.layout + child.path;

                return (
                  location.pathname === childPath ||
                  location.pathname.startsWith(childPath + "/")
                );
              });

            // Parent menus.
            if (hasChildren) {
              const isExpanded = expandedMenus[item.name] ?? false;

              return (
                <React.Fragment key={item.name}>
                  <li className="w-full list-none">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      data-active={isParentActive ? "true" : "false"}
                      data-glow-target="true"
                      title={isCollapsed ? item.name : undefined}
                      className={navLinkClass(isParentActive, false, true)}
                      onMouseEnter={(e) => moveGlowToElement(e.currentTarget)}
                      onClick={() => {
                        if (!isCollapsed) {
                          setExpandedMenus((prev) =>
                            prev[item.name] ? {} : { [item.name]: true },
                          );
                        }
                      }}
                    >
                      <span className={iconClass(isParentActive, true)}>
                        {item.icon}
                      </span>

                      {!isCollapsed && (
                        <>
                          <span className={labelClass}>{item.name}</span>

                          <span className="ml-auto shrink-0 pl-2 opacity-60">
                            {isExpanded ? <IoIosArrowDown /> : <IoIosArrowUp />}
                          </span>
                        </>
                      )}
                    </button>
                  </li>

                  {/* Parent menu children */}
                  {isExpanded &&
                    !isCollapsed &&
                    item.children.map((child) => {
                      const childFullPath = child.layout + child.path;

                      const isChildActive =
                        location.pathname === childFullPath ||
                        location.pathname.startsWith(childFullPath + "/");

                      return (
                        <li
                          key={child.path}
                          className="ml-3.75 w-51.25 list-none"
                        >
                          <NavLink
                            to={childFullPath}
                            data-active={isChildActive ? "true" : "false"}
                            data-glow-target="true"
                            className={() =>
                              `${navLinkClass(isChildActive, true)} pl-7 text-sm`
                            }
                            onMouseEnter={(e) =>
                              moveGlowToElement(e.currentTarget)
                            }
                          >
                            <span
                              className={`flex min-w-4 shrink-0 justify-center ${
                                isChildActive
                                  ? "text-white/90"
                                  : "text-slate-300"
                              }`}
                            >
                              <GoDotFill />
                            </span>
                            <span className={labelClass}>{child.name}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                </React.Fragment>
              );
            }

            // Regular navigation links.
            const itemFullPath = item.layout + item.path;

            const isItemActive =
              location.pathname === itemFullPath ||
              location.pathname.startsWith(itemFullPath + "/");

            return (
              <li key={item.path || index} className="w-full list-none">
                <NavLink
                  to={itemFullPath}
                  data-active={isItemActive ? "true" : "false"}
                  data-glow-target="true"
                  title={isCollapsed ? item.name : undefined}
                  className={({ isActive }) => navLinkClass(isActive)}
                  onMouseEnter={(e) => moveGlowToElement(e.currentTarget)}
                  onClick={() => setExpandedMenus({})}
                >
                  <span className={iconClass(isItemActive)}>
                    {item.icon || "▪️"}
                  </span>

                  {!isCollapsed && (
                    <span className={labelClass}>{item.name}</span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="relative z-10 mt-auto">
        <div
          aria-hidden
          className="mb-2 h-px w-[calc(100%-12px)] bg-linear-to-r from-transparent via-slate-300/70 to-transparent"
        />
        <button
          type="button"
          className={`flex shrink-0 items-center overflow-hidden rounded-full px-3 py-2 text-base outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-rose-400 ${
            isCollapsed ? "w-15 justify-center" : "w-55 justify-start"
          } ${
            isLiveScanning
              ? "pointer-events-none cursor-not-allowed opacity-60"
              : "cursor-pointer opacity-100 hover:bg-rose-50 hover:shadow-sm"
          }`}
          onClick={() => setIsLogoutModalOpen(true)}
        >
          <span className="grid size-8 min-w-8 shrink-0 place-items-center rounded-xl bg-rose-100">
            <MdLogout size={18} className="text-red-600" />
          </span>

          {!isCollapsed && (
            <span className="truncate pl-3 font-semibold text-red-600">
              Logout
            </span>
          )}
        </button>
      </div>

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => !isLoggingOut && setIsLogoutModalOpen(false)}
        onConfirm={handleLogOut}
        isLoading={isLoggingOut}
      />
    </aside>
  );
};

export default Sidebar;
