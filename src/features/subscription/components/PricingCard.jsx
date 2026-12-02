import { FiCheck, FiX } from 'react-icons/fi';
import { TbCoins } from 'react-icons/tb';
import { FaCrown } from 'react-icons/fa';
import { RiDeleteBin6Line } from "react-icons/ri";
import { MdEdit } from "react-icons/md";

export default function PricingCard({
  title,
  subtitle,
  price,
  period,
  credits,
  features,
  isPopular,
  isCurrent,
  cardBg,
  borderColor,
  onUpgrade,
  onEdit,
  onDelete,
  buttonLabel,
  variant = 'standard',
  isSuperAdmin = false,
}) {
  const isAccent = variant === 'accent';

  return (
    <div
      className={`${cardBg} rounded-[30px] p-1 pb-4 min-h-[525px] flex flex-col justify-between ${
        borderColor ? `border ${borderColor}` : ''
      } ${isPopular ? 'shadow-xl' : ''} min-w-[270px] sm:min-w-[300px] lg:min-w-0 flex-1`}
    >
      {/* Header Label */}
      <div
        className={`p-4 pb-2 ${
          isPopular || isAccent ? 'flex justify-between items-center text-white' : ''
        }`}
      >
        <h3
          className={`font-semibold tracking-wide text-[17px] ${
            isPopular || isAccent ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          {title}
        </h3>
        {isPopular && (
          <div className="bg-white text-[#0F172A] tracking-wide text-[12px] font-semibold px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-2xs">
            <span>★ Popular</span>
          </div>
        )}
        {isAccent && (
          <div className="bg-gray-700 tracking-wide text-[12px] font-semibold px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-2xs text-amber-300">
            <FaCrown className="h-3 w-3" />
            <span>ACCENT</span>
          </div>
        )}
      </div>

      {/* Card Content Inner Container */}
      <div className="relative bg-white rounded-3xl p-6 flex-1 flex flex-col justify-between shadow-xs">
        <div>
          <p className="text-[14px] text-[#000000] font-medium tracking-normal leading-snug mb-4">
            {subtitle}
          </p>

          <div className="my-1 flex items-baseline space-x-1">
            <span className="text-3xl font-semibold text-[#0F172A]">{price}</span>
            {period && <span className="text-sm text-[#252525] font-medium">{period}</span>}
          </div>

          <div className="inline-flex items-center space-x-1.5 tracking-wide text-[14px] bg-[#EFF6FF] text-[#252525] px-3.5 py-1.5 rounded-full font-semibold my-2 border border-blue-100">
            <TbCoins className="w-3.5 h-3.5 text-[#252525]" />
            <span>{credits}</span>
          </div>

          <div className="my-4">
            {isCurrent ? (
              <button
                disabled
                className="w-full py-3 rounded-full text-sm font-semibold tracking-wide bg-[#F1F5F9] text-cd-muted cursor-default text-center block"
              >
                Current Plan
              </button>
            ) : (
              <button
                onClick={onUpgrade}
                className={`w-full py-3 rounded-full text-sm font-semibold tracking-wide text-white transition shadow-sm text-center block ${
                  isAccent ? 'bg-slate-900 hover:bg-indigo-950' : 'bg-cd-brand hover:bg-blue-700'
                }`}
              >
                {buttonLabel || `Upgrade ${title}`}
              </button>
            )}
          </div>

          <div className="space-y-3.5 text-xs text-slate-700 mt-6 font-medium">
            {features.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-center text-sm tracking-wide space-x-3 ${
                  item.negative ? 'text-[#EF4444] font-medium' : ''
                }`}
              >
                {item.negative ? (
                  <FiX className="w-4 h-4 shrink-0 stroke-[2.5]" />
                ) : (
                  <FiCheck className="w-4 h-4 text-[#16A34A] shrink-0 stroke-[2.5]" />
                )}
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Floating Action Buttons (Forward Layer) */}
        {isSuperAdmin && (
          <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3.5">
            <button
              type="button"
              aria-label="Edit"
              onClick={onEdit}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white text-[#4361EE] shadow-[0_4px_14px_rgba(15,23,42,0.12)] transition hover:border-[#4361EE]/40 hover:bg-[#4361EE]/5 active:scale-95"
            >
              <MdEdit className="h-[17px] w-[17px]" />
            </button>

            <button
              type="button"
              aria-label="Delete"
              onClick={onDelete}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white text-[#F43F5E] shadow-[0_4px_14px_rgba(15,23,42,0.12)] transition hover:border-[#F43F5E]/40 hover:bg-[#F43F5E]/5 active:scale-95"
            >
              <RiDeleteBin6Line className="h-[17px] w-[17px]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}