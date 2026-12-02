import { PiArrowBendUpLeftBold  } from "react-icons/pi";
import toast from 'react-hot-toast';
import { purchaseHistoryData } from '../data/dashboardData';

export default function PurchaseHistory({ setActiveTab }) {
  const handleDownload = (id) => {
    toast.success(`Downloading invoice ${id}...`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#F1F4FC] border border-[#DBEAFE] rounded-xl p-5 flex items-center space-x-4">
        <button 
          onClick={() => setActiveTab('subscription')}
          className="w-9 h-9 rounded-lg bg-white border cursor-pointer  border-slate-200 flex items-center justify-center text-slate-700 hover:text-slate-900 shadow-2xs transition"
        >
          <PiArrowBendUpLeftBold  className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold text-[#0F172A]">Purchase History</h2>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 font-[Outfit]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F1F4FC] text-[14px] tracking-wide font-semibold text-[#1D1B20] border-b border-slate-200">
                <th className="py-4 px-6">Purchase Date</th>
                <th className="py-4 px-6">Transaction ID</th>
                <th className="py-4 px-6">Package</th>
                <th className="py-4 px-6">Credits</th>
                <th className="py-4 px-6">Price</th>
                <th className="py-4 px-6">Payment Method</th>
                <th className="py-4 px-6 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {purchaseHistoryData.map((tx, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition">
                  <td className="py-4 px-6 font-bold text-[#0F172A]">{tx.date}</td>
                  <td className="py-4 px-6 text-slate-600 font-mono text-[11px]">{tx.id}</td>
                  <td className="py-4 px-6 text-slate-700 font-medium">{tx.package}</td>
                  <td className="py-4 px-6 text-slate-700">{tx.credits}</td>
                  <td className="py-4 px-6 font-bold text-[#0F172A]">{tx.price}</td>
                  <td className="py-4 px-6">
                    {tx.method === 'UPI' ? (
                      <span className="inline-flex items-center space-x-2 text-slate-700 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block"></span>
                        <span>UPI</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">NA</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button 
                      onClick={() => handleDownload(tx.id)}
                      className="text-[#2563EB] hover:text-blue-700 font-bold text-xs"
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
