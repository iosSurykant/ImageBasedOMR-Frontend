import { useState } from 'react';
import { FiCheck, FiX, FiUsers, FiPlus, FiMinus } from 'react-icons/fi';
import { LuScanLine } from "react-icons/lu";
import { HiOutlineChartBar } from 'react-icons/hi2';
import { INITIAL_COMPARE_TOGGLES } from '../data/dashboardData';

const parseComparison = (comparison) => {
  const values = { A: [], B: [], C: [] };
  if (typeof comparison !== 'string') return values;

  comparison.split(',').forEach((entry) => {
    const match = entry.trim().match(/^([ABC])([01])$/);
    if (match) values[match[1]].push(match[2] === '1');
  });

  return values;
};

export default function ComparePlans({ handleUpgrade, plansData = [] }) {
  const plans = (Array.isArray(plansData) ? plansData : []).map((plan) => ({
    id: plan.packId ?? plan.packageId ?? plan.packageName,
    name: plan.packageName || 'Untitled Plan',
    price: `₹ ${Number(plan.amount ?? 0).toLocaleString('en-IN')}`,
    cta: plan.buttonName || plan.buttonDesign || 'Get Start',
    creditLimit: plan.creditLimit ?? 0,
    comparison: parseComparison(plan.comparison),
  }));

  const createToggleFeatures = (items, comparisonKey) =>
    items.map(({ id, label }, index) => ({
      id,
      label,
      values: Object.fromEntries(
        plans.map((plan) => [plan.id, plan.comparison[comparisonKey][index] ?? false])
      ),
    }));

  const createValueFeature = ({ id, label, unit }, getValue) => ({
    id,
    label,
    values: Object.fromEntries(plans.map((plan) => [plan.id, `${getValue(plan)} ${unit}`])),
  });

  const [selectedMobilePlan, setSelectedMobilePlan] = useState(null);
  const activeMobilePlanId = plans.some((plan) => plan.id === selectedMobilePlan)
    ? selectedMobilePlan
    : plans[0]?.id;

  // 2. Dynamic State for Collapsible Sections
  const [openSections, setOpenSections] = useState({
    scanning: true,
    exports: true,
    support: true,
  });

  const toggleSection = (sectionKey) => {
    setOpenSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  // Render rows from the shared labels and each package's encoded comparison values.
  const compareData = [
    { key: 'scanning', dataKey: 'scanning', title: 'Scanning & Credits', icon: LuScanLine },
    { key: 'exports', dataKey: 'export', title: 'Exports & Analysis', icon: HiOutlineChartBar },
    { key: 'support', dataKey: 'support', title: 'Team & Support', icon: FiUsers },
  ].map(({ key, dataKey, title, icon }) => ({
    key,
    title,
    icon,
    features: [
      ...(dataKey === 'scanning'
        ? [
          createValueFeature(
            INITIAL_COMPARE_TOGGLES.monthlyCreditLimit,
            (plan) => plan.creditLimit
          ),
          ]
        : []),
      ...createToggleFeatures(
        INITIAL_COMPARE_TOGGLES[dataKey],
        dataKey === 'scanning' ? 'A' : dataKey === 'export' ? 'B' : 'C'
      ),
    ],
  }));

  // Helper function to render boolean icons or plain text values
  const renderValue = (value) => {
    if (value === true) {
      return <FiCheck className="w-4 h-4 text-[#16A34A] stroke-[2.5]" />;
    }
    if (value === false) {
      return <FiX className="w-4 h-4 text-[#EF4444] stroke-[2.5]" />;
    }
    return <span className="font-semibold text-slate-900">{value}</span>;
  };

  return (
    <div className="mt-12 pb-8">
      <div className="mb-6">
        <h2 className="text-[26px] tracking-wide font-bold text-[#0F172A]">Compare Plans</h2>
        <p className="text-sm tracking-wide text-slate-500 font-medium">
          See what's included in each plan and choose the best fit for your needs.
        </p>
      </div>

      {/* Dynamic Mobile/Tablet Plan Switcher */}
      <div className="md:hidden flex bg-[#EFF6FF] p-1.5 rounded-2xl mb-4 border border-blue-100">
        {plans.map((plan) => (
          <button
            key={plan.id}
            onClick={() => setSelectedMobilePlan(plan.id)}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${activeMobilePlanId === plan.id
                ? 'bg-cd-brand text-white shadow-xs'
                : 'text-[#54555A]'
              }`}
          >
            {plan.name} Plan
          </button>
        ))}
      </div>

      {/* Matrix Table Container */}
      <div className="bg-white rounded-lg border border-slate-200/80 overflow-hidden shadow-2xs">
        {/* Dynamic Desktop Header Row */}
        <div className="hidden md:grid grid-cols-4 bg-[#E8EDFD] border-b border-slate-200/80 divide-x divide-white">
          <div className="p-6 flex items-center">
            <span className="text-base tracking-wide font-semibold text-[#0F172A]">Features</span>
          </div>
          {plans.map((plan) => (
            <div key={plan.id} className="p-6 text-center">
              <div className="text-base tracking-wide font-semibold text-[#0F172A]">
                {plan.name}
              </div>
              <div className="text-xs text-slate-600 mt-1 font-semibold">{plan.price}</div>
              {plan.cta && (
                <button
                  onClick={() => handleUpgrade(plan.name)}
                  className="mt-3 text-xs border border-[#54555A] tracking-wide font-medium hover:bg-slate-50 bg-white px-5 py-1.5 rounded-full text-[#54555A] cursor-pointer transition shadow-2xs"
                >
                  {plan.cta}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Dynamic Comparison Sections */}
        {compareData.map((section) => {
          const IconComponent = section.icon;
          const isOpen = openSections[section.key];

          return (
            <div key={section.key}>
              {/* Collapsible Header */}
              <div
                onClick={() => toggleSection(section.key)}
                className="bg-[#EFF6FF]/80 px-6 py-4 flex items-center justify-between border-b border-slate-200/80 cursor-pointer select-none hover:bg-[#EFF6FF]"
              >
                <div className="flex items-center space-x-2.5 text-cd-brand">
                  <IconComponent className="w-4 h-4" />
                  <span className="text-sm md:text-base font-semibold tracking-wide">
                    {section.title}
                  </span>
                </div>
                <span className="text-slate-500 font-bold text-sm">
                  {isOpen ? (
                    <FiMinus className="stroke-[2.5]" />
                  ) : (
                    <FiPlus className="stroke-[2.5]" />
                  )}
                </span>
              </div>

              {/* Collapsible Content */}
              {isOpen && (
                <div className="divide-y divide-slate-200/80 text-xs text-slate-700">
                  {section.features.map((feature, featureIdx) => (
                    <div
                      key={feature.id ?? featureIdx}
                      className="grid grid-cols-2 md:grid-cols-4 items-center divide-x divide-slate-200/70"
                    >
                      {/* Feature Label */}
                      <div className="font-medium text-sm tracking-wide text-slate-800 py-4 px-6">
                        {feature.label}
                      </div>

                      {/* Desktop Columns with Vertical Borders */}
                      {plans.map((plan) => (
                        <div
                          key={plan.id}
                          className="hidden md:flex justify-center text-sm tracking-wide font-medium items-center py-4 px-6 min-h-[52px]"
                        >
                          {renderValue(feature.values[plan.id])}
                        </div>
                      ))}

                      {/* Mobile Column (Selected plan only) */}
                      <div className="md:hidden flex justify-end items-center py-4 px-6">
                        {renderValue(feature.values[activeMobilePlanId])}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
