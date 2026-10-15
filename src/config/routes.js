import React from "react";

import { ROLES } from "./roles"

// Non-WebData Feature Components
import Index from "../features/Dashboard/Index";
import Profile from "../auth/Profile";
import UserManagment from "../features/UserManagement/UserManagment";
import Template from "../features/TemplateManager/Template";
// import ResultGeneration from "../features/ResultGeneration/ResultGeneration";
import ScanedList from "../features/ScannedData/ScanedData";
import Pricing from "features/Subscription/PricingHome";
import PaymentStatus from "features/Subscription/pages/PaymentStatus";
import SubscriptionCreate from "features/Subscription/pages/CreateSubscription";
import TemplateEditor from "../features/TemplateManager/TemplateEditor";
// import ResultTablePage from "../common/ResultTablePage";

// Auth Components
import Login from "../auth/Login";
import Signup from "../auth/Signup";

// Test Managment
import TestManagment from "features/TestManagment/TestManagment";

// Pre-Design
import PreDesign from "features/PreDesign/PreDesign";

// Custom Design
import TemplateBuilder from "features/TemplateBuilder/TemplateBuilder";
import TemplateList from "features/TemplateBuilder/TemplateList";
import TemplateDetail from "features/TemplateBuilder/TemplateDetail";

// Result Generation
import ResultGeneration from "../features/ResultGeneration/ResultGeneration";
import ResultTablePage from "../common/ResultTablePage";


// Font Awesome Icons
import { BiHomeAlt2 } from "react-icons/bi";
import { HiOutlineUsers } from "react-icons/hi";
import { ImInsertTemplate } from "react-icons/im";
import { BsBarChart } from "react-icons/bs";
import { IoPricetagsOutline } from "react-icons/io5";
import { CiMenuFries } from "react-icons/ci";
import { MdOutlineFactCheck, MdOutlineTaskAlt } from "react-icons/md";
import OMRDashboard from "features/LiveScan/OMRDashboard";
import DataFinalization from "../features/DataFinalization/DataFinalization";
import FinalizationDetail from "../features/DataFinalization/FinalizationDetail";



const { ADMIN, OPERATOR, MODERATOR } = ROLES


const routes = [

  // AUTH LAYOUT ROUTES-------------------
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

  // APP NESTED LAYOUT ROUTES (With Sidebar/Navbar)
  {
    path: "/index",
    name: "Dashboard",
    icon: <BiHomeAlt2 />,
    component: Index,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR]
  },
  {
    path: "/user-managment",
    name: "User Managment",
    icon: <HiOutlineUsers />,
    component: UserManagment,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN]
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
    roles: [ADMIN, MODERATOR],
  },

  {
    path: "/pre-design",
    name: "Pre Design",
    parent: "Template Manager",
    component: PreDesign,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, MODERATOR],
  },

  {
    path: "/custom-design",
    name: "Custom Design",
    parent: "Template Manager",
    component: TemplateList,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, MODERATOR],
  },

  // TEST MANAGEMENT-------------------
  {
    path: "/test-mgt",
    name: "Test Managment",
    icon: <MdOutlineTaskAlt />,
    component: TestManagment,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  // Live Scanning---------------------
  {
    path: "/omr-dashboard",
    name: "OMR Scan",
    component: OMRDashboard,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  // Template Builder------------------- 
  {
    path: "/custom-design/create",
    component: TemplateBuilder,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR],
  },

  {
    path: "/custom-design/edit/:id",
    component: TemplateBuilder,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR],
  },

  {
    path: "/custom-design/view/:id",
    component: TemplateDetail,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, MODERATOR],
  },


  // SCANNED DATA--------------------
  {
    path: "/scaned-list",
    name: "Scanned List",
    icon: <CiMenuFries />,
    component: ScanedList,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  // DATA FINALIZATON--------------
  {
    path: "/data-finalization",
    name: "Data Finalization",
    icon: <MdOutlineFactCheck />,
    component: DataFinalization,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },
  {
    path: "/data-finalization/:id",
    component: FinalizationDetail,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  // RESULT GENERATION--------------
  {
    path: "/result-generation",
    name: "Result Generation",
    icon: <BsBarChart />,
    component: ResultGeneration,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },
  {
    path: "/result-table",
    component: ResultTablePage,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/pricing",
    name: "Subscription",
    icon: <IoPricetagsOutline />,
    component: Pricing,
    layout: "/app",
    showInSidebar: true,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/payment-status",
    component: PaymentStatus,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },
  {
    path: "/template/create-template/:Id",
    component: TemplateEditor,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/user-profile",
    name: "Profile",
    component: Profile,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/app/result-table",
    component: ResultTablePage,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/app/Subscription/create",
    component: SubscriptionCreate,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },

  {
    path: "/payment-status",
    component: PaymentStatus,
    layout: "/app",
    showInSidebar: false,
    roles: [ADMIN, OPERATOR, MODERATOR],
  },
];

export default routes;
