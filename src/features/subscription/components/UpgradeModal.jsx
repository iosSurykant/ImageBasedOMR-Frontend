import { FiShield } from 'react-icons/fi';

export default function UpgradeModal({ targetPlan, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
        <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-4">
          <FiShield className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#0F172A] mb-1">Confirm Upgrade</h3>
        <p className="text-xs text-slate-500 mb-6 leading-relaxed">
          You are upgrading to <span className="font-bold text-slate-800">{targetPlan} Plan</span>. This will immediately apply to your account.
        </p>

        <div className="bg-slate-50 p-4 rounded-2xl mb-6 space-y-2.5 text-xs border border-slate-100">
          <div className="flex justify-between text-slate-600">
            <span>Selected Plan:</span>
            <span className="font-bold text-[#0F172A]">{targetPlan} Plan</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Billing:</span>
            <span className="font-medium text-[#0F172A]">Monthly</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2.5 font-bold text-[#0F172A]">
            <span>Total Amount:</span>
            <span>{targetPlan === 'Pro' ? '₹ 100 /mo' : '₹ 3999 /mo'}</span>
          </div>
        </div>

        <div className="flex space-x-3">
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-full transition"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 py-3 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold rounded-full transition shadow-md"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
