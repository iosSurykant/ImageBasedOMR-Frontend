import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { MdLogout } from "react-icons/md";
import { IoClose } from "react-icons/io5";
import { FaChevronDown, FaChevronRight } from "react-icons/fa";
import { toast } from "react-toastify";
import { useScan } from "context/ScanningContext";
import { logout } from "helper/userManagment_helper";
import { GoDotFill } from "react-icons/go";

// --- CSS STYLES DECLARED BEFORE COMPONENT ---

const linkStyle = {
  width: "100%",
  border: 0,
  borderRadius: 50,
  textAlign: "left",
  textDecoration: "none",
  whiteSpace: "nowrap",
  letterSpacing: ".5px",
  color: "#333",
  transition: "all .25s ease",
};

const sidebarStyle = {
  width: 280,
  height: "100vh",
  background: "#fff",
  borderRight: "1px solid #eef2f5",
  zIndex: 10,
  fontFamily: "outfit",
  overflowY: "auto",
};

const glowStyle = {
  position: "absolute",
  left: "50%",
  top: "20%",
  transform: "translate(-50%,-50%)",
  width: 290,
  height: 280,
  borderRadius: "50%",
  background: "rgba(182,151,255,.3)",
  filter: "blur(30px)",
  pointerEvents: "none",
};

const headerStyle = {
  zIndex: 2,
};

const titleStyle = {
  fontSize: "1.35rem",
  whiteSpace: "nowrap",
};

const highlightStyle = {
  color: "#2f80ed",
};

const closeBtnStyle = {
  width: 36,
  height: 36,
};

const navListStyle = {
  gap: ".7rem",
  width: "100%",
  zIndex: 2,
  padding: 0,
  listStyle: "none",
};

const childNavListStyle = {
  gap: ".35rem",
  padding: 0,
  listStyle: "none",
};

const logoutStyle = {
  width: 220,
  fontSize: 16,
  borderRadius: 50,
  zIndex: 2,
  marginTop: "auto",
};

// --- COMPONENT ---

const TabletSidebar = ({ routes = [], setIsTabCollapsed, isTabCollapsed }) => {
  const { isLiveScanning } = useScan();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState({ "Template Manager": true });

  // 1. Get user role from local storage safely
  let userRole = "";
  try {
    userRole = JSON.parse(localStorage.getItem("userData") || "{}").role || "";
  } catch {}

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
      return toast.warning("Cannot logout while scanning is in progress.");
    }
    if (!window.confirm("Are you sure you want to logout?")) return;

    try {
      const res = await logout();
      if (!res?.state) return toast.error(res?.message || "Logout failed");
      localStorage.clear();
      toast.success("Logged out successfully");
      navigate("/authlogin");
    } catch (e) {
      toast.error(e?.response?.data?.message || e?.message || "Something went wrong");
    }
  };

  // Helper to render individual navigation links
  const renderNavLink = (routeItem, isChild = false) => {
    const fullPath = getFullPath(routeItem);
    
    return (
      <NavLink
        key={fullPath}
        to={fullPath}
        end
        onClick={handleNavigation}
        className="nav-link d-flex align-items-center py-2 tablet-drawer-item"
        style={({ isActive }) => ({
          ...linkStyle,
          padding: isChild ? "8px 12px 8px 28px" : "8px 12px",
          marginLeft: isChild ? 12 : 0,
          width: isChild ? "calc(100% - 12px)" : "100%",
          fontSize: isChild ? ".9rem" : ".95rem",
          fontWeight: isActive || checkActive(routeItem) ? 600 : 500,
          background: isActive || checkActive(routeItem) ? "#fff" : "transparent",
          opacity: isLiveScanning ? 0.6 : 1,
          cursor: isLiveScanning ? "not-allowed" : "pointer",
        })}
      >
        <span style={{ minWidth: 22, fontSize:"1rem" }}>
          {isChild ? <GoDotFill /> : routeItem.icon }
        </span>
        <span style={{ paddingLeft: isChild ? 12 : 14 }}>{routeItem.name}</span>
      </NavLink>
    );
  };

  return (
    <div className="d-flex flex-column py-4 px-3 text-dark position-relative" style={sidebarStyle}>
      <style>{`
        .tablet-drawer-item { border-radius: 50px !important; transition: all .25s ease !important; }
        .tablet-drawer-item:hover:not(.active) { background: #FAF7F7 !important; transform: translateX(4px); font-weight: 600 !important; }
        .drawer-close-btn { transition: transform .2s ease, background-color .2s ease !important; }
        .drawer-close-btn:hover { background: #f8f9fa !important; transform: rotate(90deg); }
      `}</style>

      {/* Background Glow Effect */}
      <div style={glowStyle} />

      {/* Sidebar Header */}
      <div className="d-flex justify-content-between align-items-center pr-1 mb-5 mt-2" style={headerStyle}>
        <h5 className="m-0 font-weight-bolder tracking-wide" style={titleStyle}>
          Image-Based <span style={highlightStyle}>OMR</span>
        </h5>
        <button
          type="button"
          aria-label="Close sidebar"
          className="btn p-1 border-0 shadow-none rounded-circle d-flex align-items-center justify-content-center drawer-close-btn"
          style={closeBtnStyle}
          onClick={() => setIsTabCollapsed(!isTabCollapsed)}
        >
          <IoClose size={24} color="#333" />
        </button>
      </div>

      {/* Navigation Menu List */}
      <ul className="nav flex-column flex-grow-1" style={navListStyle}>
        {menus.map((menuItem, index) => {
          // If menu has no children, render a standard link
          if (!menuItem.children?.length) {
            return (
              <li key={getFullPath(menuItem) || index} style={{ width: "100%" }}>
                {renderNavLink(menuItem)}
              </li>
            );
          }

          // If menu has children, render dropdown accordion
          const isMenuExpanded = expanded[menuItem.name] ?? false;
          const hasActiveChild = menuItem.children.some(checkActive);

          return (
            <li key={menuItem.name} style={{ width: "100%" }}>
              <button
                type="button"
                disabled={isLiveScanning}
                aria-expanded={isMenuExpanded}
                className="nav-link d-flex align-items-center py-2 tablet-drawer-item"
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [menuItem.name]: !isMenuExpanded }))
                }
                style={{
                  ...linkStyle,
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 12px",
                  fontWeight: hasActiveChild ? 600 : 500,
                  background: hasActiveChild ? "#fff" : "transparent",
                  opacity: isLiveScanning ? 0.6 : 1,
                  cursor: isLiveScanning ? "not-allowed" : "pointer",
                  zIndex: 2,
                }}>
                <span style={{ minWidth: 22, fontSize: "1.25rem" }}>
                  {menuItem.icon}
                </span>
                <span style={{ paddingLeft: 14, flex: 1 }}>{menuItem.name}</span>
                {isMenuExpanded ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
              </button>

              {/* Child Items */}
              {isMenuExpanded && (
                <ul className="nav flex-column mt-2" style={childNavListStyle}>
                  {menuItem.children.map((childRoute) => (
                    <li key={getFullPath(childRoute)} style={{ width: "100%" }}>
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
      <div
        role="button"
        tabIndex={0}
        onClick={handleLogout}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleLogout();
          }
        }}
        onMouseOver={(e) => {
          if (!isLiveScanning) e.currentTarget.style.background = "#FAFAFA";
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.background = "transparent";
        }}
        className="py-2 px-3 d-flex align-items-center"
        style={{
          ...logoutStyle,
          cursor: isLiveScanning ? "not-allowed" : "pointer",
          opacity: isLiveScanning ? 0.6 : 1,
        }}>
        <span className="mr-2 pl-2">
          <MdLogout size={22} color="red" />
        </span>
        <span style={{ color: "red", fontWeight: 600 }}>Logout</span>
      </div>
    </div>
  );
};

export default TabletSidebar;