import DashboardImage from "../../assets/App/DashboardImage.png";
import { PiScanFill } from "react-icons/pi";
import { FaRegCheckCircle, FaRegIdBadge } from "react-icons/fa";
import { CgTemplate } from "react-icons/cg";
import { IoWalletOutline } from 'react-icons/io5';
import { MdAddModerator, MdOutlineDocumentScanner } from 'react-icons/md';
import { RxCrossCircled } from 'react-icons/rx';
import { TfiPencilAlt } from 'react-icons/tfi';
import { BsBuildingExclamation } from 'react-icons/bs';
import { FiArrowUpRight, FiArrowDownRight, FiEye, FiActivity, FiPieChart, FiList, FiUsers } from 'react-icons/fi';

const initials = (s = "") =>
  String(s).trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Card with a small accent bar + icon in front of the title, shared by every panel below the metrics
const Panel = ({ icon: Icon, title, action, children, className = "" }) => (
  <div className={`flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_6px_24px_-14px_rgba(16,71,213,0.2)] ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="m-0 flex items-center gap-2.5 text-lg font-semibold tracking-wide text-slate-900 sm:text-xl">
        <span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={17} />
        </span>
        {title}
      </h2>
      {action}
    </div>
    {children}
  </div>
);

const ViewLink = ({ href, children }) => (
  <a
    href={href}
    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 no-underline transition hover:bg-blue-50 ${focusRing}`}
  >
    {children} <FiArrowUpRight size={13} />
  </a>
);

const Dashboard = () => {
  // Mock Data arrays for 100% visual parity
  const metrics = [
    { title: "Total Template", value: "126", trend: "12.5%", isUp: true, color: "#6f42c1", bg: "#f3f0fc", icon: <CgTemplate /> },
    { title: "Total Wallet Credits", value: "₹ 2,450.00", trend: "5%", isUp: true, color: "#28a745", bg: "#e9f7ef", icon: <IoWalletOutline /> },
    { title: "Total Scanned Records", value: "12,456", trend: "7%", isUp: true, color: "#007bff", bg: "#e6f2ff", icon: <MdOutlineDocumentScanner /> },
    { title: "Total Failed Records", value: "34", trend: "2%", isUp: true, color: "#dc3545", bg: "#fdf2f3", icon: <RxCrossCircled /> },
    { title: "Total Operators", value: "5", trend: "1%", isUp: true, color: "#ffc107", bg: "#fff9e6", icon: <FaRegIdBadge /> },
    { title: "Total Moderator", value: "2", trend: "1%", isUp: true, color: "#6f42c1", bg: "#f3f0fc", icon: <MdAddModerator /> },
    { title: "Pending Finalization", value: "34", trend: "2%", isUp: true, color: "#17a2b8", bg: "#e8f6f8", icon: <BsBuildingExclamation /> },
    { title: "Total Result Generate", value: "64", trend: "10%", isUp: true, color: "#28a745", bg: "#e9f7ef", icon: <TfiPencilAlt /> }
  ];

  const results = [
    { name: "Mathematics - Class 10", sheets: 150, date: "21 May 2024, 10:30 AM", status: "Completed" },
    { name: "Science - Class 12", sheets: 200, date: "21 May 2024, 09:15 AM", status: "Completed" },
    { name: "English - Class 10", sheets: 120, date: "20 May 2024, 02:20 PM", status: "Completed" },
    { name: "Physics - Class 9", sheets: 90, date: "19 May 2024, 11:10 AM", status: "Processing" }
  ];

  const activities = [
    { name: "Admin User", role: "Admin", action: 'Generated results for "Mathematics - Class 10"', time: "2 min ago", roleBg: "#e6f0ff", roleColor: "#007bff" },
    { name: "John Operator", role: "Operator", action: 'Scanned 150 sheets for "Science - Class 12"', time: "15 min ago", roleBg: "#e6f9f0", roleColor: "#28a745" },
    { name: "Priya Moderator", role: "Moderator", action: 'Finalized results for "English - Class 10"', time: "1 hr ago", roleBg: "#f3f0fc", roleColor: "#6f42c1" },
    { name: "Priya Moderator", role: "Moderator", action: 'Finalized results for "English - Class 10"', time: "1 hr ago", roleBg: "#f3f0fc", roleColor: "#6f42c1" }
  ];

  const statusLegend = [
    { label: "Completed", value: "10,525 (82%)", color: "#3D51F4" },
    { label: "Processing", value: "13,560 (12%)", color: "#34C759" },
    { label: "Failed", value: "245 (2%)", color: "#FF2D55" },
    { label: "Pending", value: "1254 (8%)", color: "#ffc107" },
  ];

  const LINE = "M 50 70 C 90 80, 90 100, 130 110 C 170 120, 170 170, 210 170 C 250 170, 250 115, 290 115 C 330 115, 330 110, 370 110 C 410 110, 410 125, 450 125 C 490 125, 490 125, 530 125 C 570 125, 570 155, 610 155 C 650 155, 650 145, 690 145 C 730 145, 730 190, 770 190";
  const POINTS = [[50, 70], [130, 110], [210, 170], [290, 115], [370, 110], [450, 125], [530, 125], [610, 155], [690, 145], [770, 190]];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];

  return (
    <div className="w-full rounded-b-[20px] bg-white font-['outfit']">
      <style>
        {`
          @keyframes dbIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
          .db-in { animation: dbIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .db-in { animation: none; } }
        `}
      </style>

      {/* HERO BANNER */}
      <div className="relative mb-5 h-55 rounded-2xl ring-1 ring-inset ring-blue-100">
        {/* background layer is clipped; the floating cards on top are not */}
        <div aria-hidden className="absolute inset-0 overflow-hidden rounded-2xl bg-linear-to-r from-[#EDF1FC] via-white to-[#E3ECFF]">
          <span className="absolute -right-12 -top-20 h-60 w-60 rounded-full bg-blue-400/20 blur-3xl" />
          <span className="absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-indigo-400/15 blur-3xl" />
        </div>

        <div className="relative flex h-full flex-col items-center justify-between md:flex-row">

          <div className="mb-4 h-full w-full p-4 md:mb-0 md:p-7 lg:w-[45%] xl:w-[35%]">
            <h2 className="mb-1 mt-0 text-[1.3rem] font-bold text-slate-900 lg:text-[0.9rem] xl:text-[1.3rem]">
              Simplify OMR Processing.
            </h2>
            <h2 className="mb-3 mt-0 bg-linear-to-r from-[#1047D5] to-[#3969FE] bg-clip-text text-[1.3rem] font-bold text-transparent lg:text-[0.9rem] xl:text-[1.3rem]">
              Save Time. Get Accurate Results.
            </h2>
            <p className="m-0 hidden text-left text-[0.75rem] leading-[1.7] text-slate-600 md:block xl:text-[0.8rem]">
              Upload, scan, finalize data, and generate results seamlessly - all in one place.
            </p>
          </div>

          {/* Image & Floating Cards Section */}
          <div className="relative flex h-full items-center justify-center">

            {/* Top Floating Card: Scanning Progress */}
            <div className="absolute -left-[20px] top-[28px] z-10 flex w-[180px] items-center rounded-[16px] bg-white/95 p-2.5 shadow-xl shadow-blue-900/10 ring-1 ring-slate-100 backdrop-blur md:w-[210px] lg:-left-[40px] xl:-left-[60px]">
              <span className="mr-3 flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#EAF0FF] to-white text-[#2f80ed] ring-1 ring-blue-100">
                <PiScanFill size={18} />
              </span>
              <div className="min-w-0">
                <span className="mb-0 block text-[0.7rem] font-medium leading-[1.2] text-slate-500">
                  Scanning Progress
                </span>
                <div className="mt-1 text-[0.85rem] font-bold leading-[1.2] text-slate-900">
                  12,455 / 15,000
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[83%] rounded-full bg-linear-to-r from-[#1047D5] to-[#3969FE]" />
                </div>
              </div>
            </div>

            {/* Bottom Floating Card: Accuracy Rate */}
            <div className="absolute bottom-[40px] -left-[80px] z-10 flex w-[150px] items-center rounded-[16px] bg-white/95 p-2.5 shadow-xl shadow-emerald-900/10 ring-1 ring-slate-100 backdrop-blur md:w-[180px] xl:-left-[130px]">
              <span className="mr-3 flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#E9F7EF] to-white text-[#28a745] ring-1 ring-emerald-100">
                <FaRegCheckCircle size={16} />
              </span>
              <div>
                <span className="mb-0 block text-[0.7rem] font-medium leading-[1.2] text-slate-500">
                  Accuracy Rate
                </span>
                <div className="mt-1 text-[1rem] font-bold leading-[1.2] text-emerald-600">
                  98.8%
                </div>
              </div>
            </div>

            {/* Core Mockup Graphic */}
            <img src={DashboardImage} alt="Admin Mockup" className="h-full rounded-[16px] object-cover" />
          </div>

        </div>
      </div>

      {/* METRIC CARD GRID */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {metrics.map((m, i) => (
          <div
            key={i}
            style={{ animationDelay: `${i * 50}ms` }}
            className="db-in group relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_6px_24px_-14px_rgba(16,71,213,0.2)] transition hover:-translate-y-1 hover:shadow-[0_16px_32px_-14px_rgba(16,71,213,0.3)]"
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(to right, ${m.color}, ${m.color}55)` }} />
            <div className="flex items-start gap-3.5">
              <div
                className="grid size-12 shrink-0 place-items-center rounded-xl text-[24px] ring-1 ring-inset ring-black/5 transition group-hover:scale-105"
                style={{ background: `linear-gradient(135deg, ${m.bg}, #fff)`, color: m.color }}
              >
                {m.icon}
              </div>

              <div className="min-w-0">
                <span className="mb-1 block text-[0.82rem] font-semibold text-slate-500">{m.title}</span>
                <h3 className="m-0 mb-2 truncate text-[1.4rem] font-bold tracking-tight text-slate-900">{m.value}</h3>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold ${
                    m.isUp ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {m.isUp ? <FiArrowUpRight size={13} /> : <FiArrowDownRight size={13} />} {m.trend}
                </span>
                <span className="ml-1.5 text-[0.72rem] text-slate-400">vs last month</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CHARTS CONTAINER SECTION */}
      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Line Chart */}
        <div className="xl:col-span-7">
          <Panel
            icon={FiActivity}
            title="Scan Overview"
            action={
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 sm:inline">Jan - Oct</span>
                <ViewLink href="#details">View Details</ViewLink>
              </div>
            }
          >
            <div className="relative h-[250px] w-full">
              <svg viewBox="0 0 820 220" className="h-full w-full" role="img" aria-label="Scans per month, January to October">
                <defs>
                  <linearGradient id="dbArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="dbLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#1047D5" />
                    <stop offset="100%" stopColor="#3969FE" />
                  </linearGradient>
                </defs>

                {[20, 70, 120, 170].map((y) => (
                  <line key={y} x1="40" y1={y} x2="780" y2={y} stroke="#e8eef9" strokeWidth="1" strokeDasharray="4 5" />
                ))}
                <line x1="40" y1="200" x2="780" y2="200" stroke="#cbd5e1" strokeWidth="1.5" />

                {[["400", 25], ["300", 75], ["200", 125], ["100", 175], ["0", 204]].map(([t, y]) => (
                  <text key={t} x="12" y={y} fill="#94a3b8" fontSize="11" textAnchor="end">{t}</text>
                ))}

                <path d={`${LINE} L 770 200 L 50 200 Z`} fill="url(#dbArea)" />
                <path d={LINE} fill="none" stroke="url(#dbLine)" strokeWidth="3" strokeLinecap="round" />

                {POINTS.map(([cx, cy]) => (
                  <circle key={cx} cx={cx} cy={cy} r="4.5" fill="#fff" stroke="#2563eb" strokeWidth="2.2" />
                ))}

                {MONTHS.map((mth, i) => (
                  <text key={mth} x={POINTS[i][0]} y="218" fill="#64748b" fontSize="12" textAnchor="middle">{mth}</text>
                ))}
              </svg>
            </div>
          </Panel>
        </div>

        {/* Donut Chart Component */}
        <div className="xl:col-span-5">
          <Panel icon={FiPieChart} title="Scan By Status">
            <div className="flex h-full flex-col items-center justify-between gap-4 sm:flex-row">

              <div className="relative flex size-[190px] shrink-0 items-center justify-center">
                <svg width="100%" height="100%" viewBox="0 0 42 42" className="donut" role="img" aria-label="Scans by status">
                  <circle cx="21" cy="21" r="15.915" fill="#fff"></circle>
                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f1f3f5" strokeWidth="4"></circle>

                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#3D51F4" strokeWidth="4" strokeDasharray="82 18" strokeDashoffset="0"></circle>
                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#34C759" strokeWidth="4" strokeDasharray="12 88" strokeDashoffset="-82"></circle>
                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#dc3545" strokeWidth="4" strokeDasharray="2 98" strokeDashoffset="-94"></circle>
                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#ffc107" strokeWidth="4" strokeDasharray="4 96" strokeDashoffset="-96"></circle>
                </svg>
                <div className="absolute text-center">
                  <h4 className="m-0 text-[1.4rem] font-bold text-slate-900">12,458</h4>
                  <small className="font-bold uppercase tracking-wider text-slate-400">Total</small>
                </div>
              </div>

              <div className="w-full grow space-y-2 text-[0.85rem] font-semibold text-slate-600 sm:pl-2">
                {statusLegend.map((l) => (
                  <div key={l.label} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2">
                    <span className="flex items-center">
                      <span className="mr-2.5 inline-block size-3 rounded-full" style={{ background: l.color }} />
                      {l.label}
                    </span>
                    <span className="text-slate-800">{l.value}</span>
                  </div>
                ))}
              </div>

            </div>
          </Panel>
        </div>
      </div>

      {/* LOWER DATA MATRIX LABELS ROW */}
      <div className="grid grid-cols-1 gap-4 pb-5 xl:grid-cols-12">
        {/* Left Side Table Lists */}
        <div className="xl:col-span-7">
          <Panel icon={FiList} title="Generated Result List" action={<ViewLink href="#all">View All</ViewLink>}>
            <div className="overflow-x-auto rounded-xl">
              <table className="w-full min-w-[560px] border-collapse text-left text-[0.85rem]">
                <thead>
                  <tr className="bg-[#F1F4FC] text-[13px] font-semibold tracking-wide text-slate-600">
                    <th className="rounded-l-xl border-0 px-3 py-3">Test/Template Name</th>
                    <th className="border-0 px-3 py-3 text-center">Total Sheets</th>
                    <th className="border-0 px-3 py-3">Generated On</th>
                    <th className="border-0 px-3 py-3">Status</th>
                    <th className="rounded-r-xl border-0 px-3 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((row, idx) => {
                    const done = row.status === "Completed";
                    return (
                      <tr key={idx} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-[#f4f7ff]">
                        <td className="px-3 py-3.5 font-semibold text-slate-900">{row.name}</td>
                        <td className="px-3 py-3.5 text-center text-slate-500">{row.sheets}</td>
                        <td className="px-3 py-3.5 text-slate-500">{row.date}</td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] font-medium ring-1 ring-inset ${
                              done ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"
                            }`}
                          >
                            <span className={`size-1.5 rounded-full ${done ? "bg-emerald-500" : "bg-amber-400"}`} />
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <button
                            type="button"
                            aria-label={`View ${row.name}`}
                            className={`grid size-9 cursor-pointer place-items-center rounded-lg border-0 bg-blue-50 p-0 text-blue-600 transition hover:bg-blue-100 ${focusRing}`}
                          >
                            <FiEye size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* Right Side Logs Section Activity Timeline */}
        <div className="xl:col-span-5">
          <Panel icon={FiUsers} title="Recent User Activity" action={<ViewLink href="#all">View All</ViewLink>}>
            <div className="relative flex flex-col gap-4">
              <span aria-hidden className="absolute bottom-3 left-[19px] top-3 w-px bg-linear-to-b from-slate-200 via-slate-200 to-transparent" />
              {activities.map((act, idx) => (
                <div key={idx} className="relative flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start">
                    <span
                      className="relative z-10 mr-3 grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold text-white shadow-md ring-2 ring-white"
                      style={{ background: `linear-gradient(135deg, ${act.roleColor}, ${act.roleColor}bb)` }}
                    >
                      {initials(act.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-[0.9rem] font-semibold text-slate-900">{act.name}</span>
                        <span className="rounded-full px-2 py-0.5 text-[0.7rem] font-semibold" style={{ backgroundColor: act.roleBg, color: act.roleColor }}>{act.role}</span>
                      </div>
                      <p className="m-0 text-[0.82rem] leading-[1.4] text-slate-500">{act.action}</p>
                    </div>
                  </div>
                  <small className="whitespace-nowrap pl-2 text-[0.75rem] text-slate-400">{act.time}</small>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;