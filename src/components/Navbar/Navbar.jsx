import { useState, useEffect, useRef } from "react";
import { GoSidebarExpand } from "react-icons/go";
import { IoNotificationsOutline, IoWalletOutline } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { FiUser, FiSettings, FiHelpCircle, FiLogOut, FiChevronDown } from 'react-icons/fi';
import { toast } from "react-hot-toast";
import { logout } from "../../services/api/userService";
import { useScan } from "../../context/ScanningContext";
import { LogoutModal } from "../common/Delete&Submit"

const Navbar = ({ brandText, isTabCollapsed, setIsTabCollapsed }) => {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { isLiveScanning, isScanning } = useScan();
  const isScanningActive = isLiveScanning || isScanning;

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const userData = JSON.parse(localStorage.getItem("userData") || "{}");
  const role = userData?.role;
  const userName = userData?.userName;
  const Role = role ? role.charAt(0).toUpperCase() + role.slice(1).toLowerCase() : "Admin";

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogOut = async () => {
    try {
      setIsLoggingOut(true);

      const res = await logout();

      if (res?.data?.state) {
        localStorage.clear();
        toast.success("Logged out successfully");
        navigate("/authlogin");
      } else {
        toast.error(res?.data?.message || "Logout failed");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Something went wrong"
      );
    }
  };

  const menuItemStyle = { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 16px', fontSize: '14px', fontWeight: 500, color: '#1e293b', cursor: 'pointer', transition: 'background-color 0.15s ease' };

  return (
    <nav className="w-full bg-white mt-4 pb-2 pt-4 px-7 font-['outfit'] rounded-t-[20px] select-none">
      <div className="w-full flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button
            className="p-0 border-0 outline-none shadow-none lg:hidden bg-transparent cursor-pointer"
            type="button"
            onClick={() => { setIsTabCollapsed(!isTabCollapsed); }}
            aria-label="Toggle Sidebar"
          >
            <GoSidebarExpand
              className="w-6 h-6 transition-transform duration-300 ease-in-out"
              style={{ transform: isTabCollapsed ? "rotate(180deg)" : "none" }}
            />
          </button>

          <div className="text-[1rem] tracking-[0.03em]">
            <p className="mb-0 text-gray-900 font-medium">
              {Role} / <span className="text-blue-600 font-semibold">{brandText}</span>
            </p>
            <p className="text-gray-500 text-xs mb-0 hidden sm:block">
              Welcome Back, {userName || "User"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-white px-2 py-1 md:px-3 md:py-2 hidden sm:flex items-center gap-2 border border-[#C7E0FF] rounded-[15px]">
            <span className="p-1 md:p-2 rounded flex items-center">
              <IoWalletOutline size={18} color="blue" />
            </span>
            <div>
              <div className="text-gray-900 text-[0.85rem] leading-[1.2] font-semibold">
                ₹ 2,450.00
              </div>
              <div className="text-gray-500 text-[0.68rem]">
                Wallet Balance
              </div>
            </div>
          </div>

          {/* Notification Bell */}
          <span
            className="flex items-center justify-center relative w-[38px] h-[38px]"
            style={{
              cursor: isScanningActive ? "not-allowed" : "pointer",
              opacity: isScanningActive ? 0.5 : 1
            }}
          >
            <IoNotificationsOutline size={24} color={isScanningActive ? "#6b7280" : "black"} />
            <span className="absolute rounded-full p-0 bg-red-600 top-1 right-1 w-2 h-2">&nbsp;</span>
          </span>

          {/* User Profile Area wrapped with dropdownRef container */}
          <div className="relative" ref={dropdownRef}>
            <div
              className="flex items-center justify-center gap-2"
              style={{
                cursor: isScanningActive ? "not-allowed" : "pointer",
                opacity: isScanningActive ? 0.5 : 1,
              }}
              onClick={() => {
                if (!isScanningActive) {
                  setIsDropdownOpen(!isDropdownOpen);
                }
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80"
                alt="Avatar"
                className="rounded-full w-9 h-9 object-cover border border-cd-line"
              />
              <div className="hidden md:block text-left">
                <div className="font-medium text-gray-900 m-0 text-[0.85rem] leading-[1.2] tracking-wider">{Role}</div>
                <small className="text-gray-500 block text-[0.70rem]">{userName || "User"}</small>
              </div>

              {/* Fixed class typo from w-4 h-w-4 to w-4 h-4 */}
              <FiChevronDown
                className={`w-4 h-4 text-gray-700 relative -top-1.5 hidden sm:block transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
              />
            </div>

            {/* Dropdown Menu Positioned Inside Ref Wrapper */}
            {isDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '120%',
                  right: '0',
                  width: '195px',
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.01)',
                  zIndex: 1000,
                  overflow: 'hidden'
                }}
              >
                <div
                  onClick={() => {
                    setIsDropdownOpen(false);
                    navigate('/app/user-profile');
                  }}
                  style={menuItemStyle}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#EDEDED')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <FiUser size={18} style={{ color: '#64748b' }} />
                  <span>My Profile</span>
                </div>

                <div
                  onClick={() => setIsDropdownOpen(false)}
                  style={menuItemStyle}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#EDEDED')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <FiSettings size={18} style={{ color: '#64748b' }} />
                  <span>Setting</span>
                </div>

                <div
                  onClick={() => setIsDropdownOpen(false)}
                  style={{ ...menuItemStyle }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#EDEDED')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <FiHelpCircle size={18} style={{ color: '#64748b' }} />
                  <span>Help & Support</span>
                </div>

                <div
                  style={{ ...menuItemStyle, backgroundColor: '#fef2f2', color: '#ef4444', paddingTop: '11px', paddingBottom: '11px' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fee2e2')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
                  onClick={() => { setIsDropdownOpen(false); setIsLogoutModalOpen(true); }}
                >
                  <FiLogOut size={18} style={{ color: '#ef4444' }} />
                  <span style={{ fontWeight: 600 }}>Log Out</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => !isLoggingOut && setIsLogoutModalOpen(false)}
        onConfirm={handleLogOut}
        isLoading={isLoggingOut}
      />
    </nav>
  );
};

export default Navbar;