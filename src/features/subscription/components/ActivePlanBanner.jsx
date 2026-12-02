import Leaf from "../../../assets/App/leaf.webp"
import banner from "../../../assets/App/SubTop.png"

export default function ActivePlanBanner({ setActiveTab }) {
  return (
    <div className="rounded-lg p-6 relative overflow-hidden"
      style={{
        backgroundImage: `url(${banner})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: '177px',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center border border-slate-100">
            <span className="w-11 h-11 rounded-full  block">
              <img src={Leaf} alt="leaf" className='w-full h-full object-contain' />
            </span>
          </div>
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">Active Plan: Free Plan</h2>
              <span className="bg-[#34C759] text-white text-[10px] font-semibold px-3 py-1 rounded-full tracking-wider uppercase">
                CURRENT
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">Purchased On: 12 Oct 2025</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 tracking-wide font-semibold text-[13px]">
          <button onClick={() => { const el = document.getElementById('pricing-section'); el?.scrollIntoView({ behavior: 'smooth' }); }}
            className="px-4 py-2 bg-white text-[#118F46] hover:bg-emerald-50 rounded-md transition border border-[#16A34A]/30 shadow-2xs">Upgrade Plan</button>

          <div className="h-8 w-px bg-slate-300/60 hidden sm:block"></div>

          <button onClick={() => setActiveTab('history')}
            className="px-4 py-2 bg-white text-[#2460FB] hover:bg-blue-50 rounded-md transition border border-[#2563EB]/30 shadow-2xs">Purchase History</button>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between items-center text-[14px] font-semibold text-slate-700 my-2">
          <span>Credits Used</span>
          <span className="text-[#0F172A] font-semibold">06 / 30 Credits Used (10%)</span>
        </div>
        <div className="w-full bg-white rounded-full h-2.5 overflow-hidden border border-blue-100/60 shadow-inner">
          <div className="bg-[#2563EB] h-full rounded-full transition-all duration-500" style={{ width: '10%' }}></div>
        </div>
      </div>
    </div>
  );
}
