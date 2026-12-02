import PricingCard from './PricingCard';

const PLAN_STYLES = {
  standard: {
    cardBg: 'bg-gradient-to-l from-[#D8D8FD] to-[#C7E0FE]',
    borderColor: 'border-[#C3D7FB]',
    isPopular: false,
  },
  featured: {
    cardBg: 'bg-[#1047D5]',
    borderColor: 'border-[#1D4ED8]',
    isPopular: true,
  },
  accent: {
    cardBg: 'bg-black',
    borderColor: 'border-slate-200',
    isPopular: false,
  },
};

export default function PricingSection({
  currentPlan,
  handleUpgrade,
  onEditPackage,
  onDeletePackage,
  searchQuery = '',
  plansData = [],
  showHeading = true,
  isSuperAdmin = false,
}) {
  const plans = (Array.isArray(plansData) ? plansData : []).map((plan) => {
    const variant = String(plan.designType ?? plan.desginType ?? 'standard').trim().toLowerCase();
    const styles = PLAN_STYLES[variant] || PLAN_STYLES.standard;
    const packageFeatures = plan.buttlePints ?? plan.bulletPoints ?? [];

    return {
      id: plan.packId ?? plan.packageId ?? plan.packageName,
      packageId: plan.packId ?? plan.packageId,
      packageData: plan,
      title: plan.packageName || 'Untitled Plan',
      subtitle: plan.subHeading || '',
      price: `₹ ${Number(plan.amount ?? 0).toLocaleString('en-IN')}`,
      credits: `${plan.creditLimit ?? 0} Credits`,
      features: (Array.isArray(packageFeatures) ? packageFeatures : []).map((feature) => ({
        text: feature.buttlePints ?? feature.bulletPoints ?? '',
        negative: feature.isChecked !== true,
      })),
      buttonLabel: plan.buttonName || plan.buttonDesign,
      variant,
      ...styles,
    };
  });

  const filteredPlans = plans.filter((plan) =>
    `${plan.title} ${plan.subtitle}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div id="pricing-section">
      {showHeading && (
        <div className="mb-6">
          <h2 className="text-2xl tracking-wide font-bold text-[#0F172A]">Choose Your Plan</h2>
          <p className="text-sm text-slate-500 mt-1 tracking-wide">
            Upgrade or change your plan to get more credits and unlock advanced features.
          </p>
        </div>
      )}

      <div className="w-full overflow-x-auto pt-1 pb-4 scroll-smooth no-scrollbar scrollbar-thin">
        <div className="flex gap-6 justify-center items-center min-w-max lg:w-full">
          {filteredPlans.map((plan) => (
            <div
              key={plan.id}
              className="snap-start flex-1 min-w-75.5 max-w-85 "
            >
              <PricingCard
                title={plan.title}
                subtitle={plan.subtitle}
                price={plan.price}
                period={plan.period}
                credits={plan.credits}
                features={plan.features}
                isPopular={plan.isPopular}
                isCurrent={currentPlan === plan.title || (plan.id === 'free' && currentPlan === 'Free')}
                cardBg={plan.cardBg}
                borderColor={plan.borderColor}
                buttonLabel={plan.buttonLabel}
                variant={plan.variant}
                isSuperAdmin={isSuperAdmin}
                onEdit={() => onEditPackage?.(plan.packageData)}
                onDelete={() => onDeletePackage?.(plan.packageId, plan.title)}
                onUpgrade={() => handleUpgrade(plan.title)}
              />
            </div>
          ))}
          {filteredPlans.length === 0 && (
            <p className="py-8 text-sm text-slate-500">No plans found.</p>
          )}
        </div>
      </div>
    </div>
  );
}