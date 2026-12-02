// import React from "react";

import { ROLES } from "./roles";

// // Auth Components
import Login from "../auth/Login";
import Signup from "../auth/Signup";
import Profile from "../auth/Profile"

// // App Components
import Dashboard from "../features/Dashboard/Dashboard";
import UserManagement from "../features/UserManagement/UserManagment";
import Template from "../features/TemplateManager/Template";
import TemplateEditor from "../features/TemplateManager/TemplateEditor";
import TestManagement from "../features/TestManagment/TestManagment";
import OMRScanningDashboard from "../features/LiveScan/OMRDashboard";
import ScannedList from "../features/ScannedData/ScanedData";
import DataFinalization from "../features/DataFinalization/DataFinalization";
import FinalizationDetail from "../features/DataFinalization/FinalizationDetail";
import ResultGeneration from "../features/ResultGeneration/ResultGeneration";
import ResultTablePage from "../features/ResultGeneration/ResultTablePage";
// import PreDesign from "../features/TemplateManager/components/PreDesign";

import TemplateBuilder from "../features/TemplateBuilder/TemplateBuilder";
import TemplateDetails from "../features/TemplateBuilder/TemplateDetail";


// // Font Awesome Icons
import { BiHomeAlt2 } from "react-icons/bi";
import { HiOutlineUsers } from "react-icons/hi";
import { ImInsertTemplate } from "react-icons/im";
import { MdOutlineFactCheck, MdOutlineTaskAlt } from "react-icons/md";
import { CiMenuFries } from "react-icons/ci";
import { BsBarChart } from "react-icons/bs";
import PreDesign from "../features/PreDesign/PreDesign";
import { IoPricetagsOutline } from "react-icons/io5";
import SubscriptionDashboard from "../features/subscription/SubscriptionDashboard";
import CreatePackage from "../features/subscription/components/CreatePackage";
import TemplateList from "../features/TemplateBuilder/TemplateList";

const { ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN } = ROLES;

const routes = [
  //   // AUTH LAYOUT ROUTES-------------------
  {
    path: "/login",
    component: Login,
    layout: "/auth",
    showInSidebar: false,
  },
  {
    path: "/signup",
    component: Signup,
    layout: "/auth",
    showInSidebar: false,
  },

  //   // APP NESTED LAYOUT ROUTES (With Sidebar/Navbar)
  {
    path: "/dashboard",
    name: "Dashboard",
    icon: <BiHomeAlt2 />,
    component: Dashboard,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },
  {
    path: "/user-management",
    name: "User Management",
    icon: <HiOutlineUsers />,
    component: UserManagement,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, SUPER_ADMIN],
  },

  // Template Management
  {
    path: "/template",
    name: "Template Design",
    icon: <ImInsertTemplate />,
    component: Template,
    layout: "/app",
    showInSidebar: true,
    parent: "Template Manager",
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/pre-design",
    name: "Pre Design",
    parent: "Template Manager",
    component: PreDesign,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/custom-design",
    name: "Your Templates",
    parent: "Template Manager",
    component: TemplateList,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  //   // TEST MANAGEMENT-------------------
  {
    path: "/test-mgt",
    name: "Test & Scan",
    icon: <MdOutlineTaskAlt />,
    component: TestManagement,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  //   // Live Scanning---------------------
  {
    path: "/omr-dashboard",
    name: "OMR Scan",
    component: OMRScanningDashboard,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  //   // Template Builder-------------------
  {
    path: "/custom-design/create",
    component: TemplateBuilder,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/custom-design/edit/:id",
    component: TemplateBuilder,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/custom-design/view/:id",
    component: TemplateDetails,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR, SUPER_ADMIN],
  },

  //   // SCANNED DATA--------------------
  {
    path: "/scaned-data",
    name: "Scanned Data",
    icon: <CiMenuFries />,
    component: ScannedList,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  //   // DATA FINALIZATON--------------
  {
    path: "/data-finalization",
    name: "Data Finalization",
    icon: <MdOutlineFactCheck />,
    component: DataFinalization,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },
  {
    path: "/data-finalization/:id",
    component: FinalizationDetail,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  //   // RESULT GENERATION--------------
  {
    path: "/result-generation",
    name: "Result Generation",
    icon: <BsBarChart />,
    component: ResultGeneration,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/result-table",
    component: ResultTablePage,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

  {
    path: "/subscription",
    name: "Subscription",
    icon: <IoPricetagsOutline />,
    component: SubscriptionDashboard,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },
  
  {
    path: "/subscription/create-package",
    component: CreatePackage,
    layout: "/app",
    showInSidebar: false,
    roles: [SUPER_ADMIN],
  },

  //   {
  //     path: "/payment-status",
  //     component: PaymentStatus,
  //     layout: "/app",
  //     showInSidebar: false,
  //     roles: [ADMIN, OPERATOR, MODERATOR],
  //   },

  {
    path: "/template/create-template/:Id",
    component: TemplateEditor,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR, SUPER_ADMIN],
  },

    {
      path: "/user-profile",
      name: "Profile",
      component: Profile,
      layout: "/app",
      showInSidebar: false,
      roles: [ADMIN, OPERATOR, MODERATOR],
    },

  //   {
  //     path: "/app/result-table",
  //     component: ResultTablePage,
  //     layout: "/app",
  //     showInSidebar: false,
  //     roles: [ADMIN, OPERATOR, MODERATOR],
  //   },

  //   {
  //     path: "/app/Subscription/create",
  //     component: SubscriptionCreate,
  //     layout: "/app",
  //     showInSidebar: false,
  //     roles: [ADMIN, OPERATOR, MODERATOR],
  //   },

  //   {
  //     path: "/payment-status",
  //     component: PaymentStatus,
  //     layout: "/app",
  //     showInSidebar: false,
  //     roles: [ADMIN, OPERATOR, MODERATOR],
  //   },
];

export default routes;
