/* eslint-disable react-refresh/only-export-components */
import { FiCheck, FiX } from 'react-icons/fi';
import {INITIAL_COMPARE_TOGGLES} from "../data/dashboardData"

export const createInitialComparePlanDetails = () => ({
  monthlyCreditLimit: INITIAL_COMPARE_TOGGLES.monthlyCreditLimit.value,
  compareToggles: {
    scanning: INITIAL_COMPARE_TOGGLES.scanning.map((item) => ({ ...item })),
    export: INITIAL_COMPARE_TOGGLES.export.map((item) => ({ ...item })),
    support: INITIAL_COMPARE_TOGGLES.support.map((item) => ({ ...item })),
  },
});

export default function SuperAdminComparePlanConfigurator({ value, onChange }) {
  const { compareToggles } = value;

  const handleCompareToggle = (sectionKey, itemId, targetValue) => {
    onChange({
      ...value,
      compareToggles: {
        ...compareToggles,
        [sectionKey]: compareToggles[sectionKey].map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            value: item.value === targetValue ? null : targetValue,
          };
        }),
      },
    });
  };

  const renderCompareSection = (title, sectionKey) => (
    <div className="mb-6 last:mb-3">
      <h3 className="text-[13px] font-semibold text-cd-brand mb-3">{title}</h3>
      <div className="space-y-3">
        {compareToggles[sectionKey].map((item) => {
          const isNo = item.value === false;
          const isYes = item.value === true;
          return (
            <div key={item.id} className="flex items-center justify-between gap-4 py-0.5">
              <span className="text-[13px] font-medium text-slate-700">{item.label}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCompareToggle(sectionKey, item.id, false)}
                  aria-label={`${item.label} Not Included`}
                  className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all cursor-pointer ${isNo
                    ? 'bg-red-50 border-red-400 text-red-600 shadow-2xs'
                    : 'bg-white border-slate-200/90 text-red-400 hover:border-red-300 hover:bg-red-50/40'
                    }`}
                >
                  <FiX className="w-3.5 h-3.5 stroke-[2.2]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCompareToggle(sectionKey, item.id, true)}
                  aria-label={`${item.label} Included`}
                  className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all cursor-pointer ${isYes
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-600 shadow-2xs'
                    : 'bg-white border-slate-200/90 text-emerald-500 hover:border-emerald-300 hover:bg-emerald-50/40'
                    }`}
                >
                  <FiCheck className="w-3.5 h-3.5 stroke-[2.2]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="pt-2">
      <div className="mb-4">
        <h2 className="text-[14px] font-bold text-slate-800">Compare Plan</h2>
        <p className="text-[12px] text-slate-500 mt-0.5">
          Configure features and values for this plan.
        </p>
      </div>

      <div className="mb-6">
        <h3 className="text-[13px] font-semibold text-[#2563EB] mb-3">Scanning Credits</h3>
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[13px] font-medium text-slate-700">Monthly Credit Limit</span>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 w-[142px] focus-within:border-[#2563EB]">
              <input
                type="number"
                value={value.monthlyCreditLimit}
                readOnly
                aria-label="Monthly Credit Limit"
                className="w-14 text-[13px] font-medium text-slate-700 bg-transparent focus:outline-none"
              />
              <span className="text-[12px] text-slate-500 select-none">Credits</span>
            </div>
          </div>

          {compareToggles.scanning.map((item) => {
            const isNo = item.value === false;
            const isYes = item.value === true;
            return (
              <div key={item.id} className="flex items-center justify-between gap-4 py-0.5">
                <span className="text-[13px] font-medium text-slate-700">{item.label}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCompareToggle('scanning', item.id, false)}
                    aria-label={`${item.label} Not Included`}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all cursor-pointer ${isNo
                      ? 'bg-red-50 border-red-400 text-red-600 shadow-2xs'
                      : 'bg-white border-slate-200/90 text-red-400 hover:border-red-300 hover:bg-red-50/40'
                      }`}
                  >
                    <FiX className="w-3.5 h-3.5 stroke-[2.2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompareToggle('scanning', item.id, true)}
                    aria-label={`${item.label} Included`}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all cursor-pointer ${isYes
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-600 shadow-2xs'
                      : 'bg-white border-slate-200/90 text-emerald-500 hover:border-emerald-300 hover:bg-emerald-50/40'
                      }`}
                  >
                    <FiCheck className="w-3.5 h-3.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {renderCompareSection('Export Analysis', 'export')}
      {renderCompareSection('Team Support', 'support')}
    </div>
  );
}
