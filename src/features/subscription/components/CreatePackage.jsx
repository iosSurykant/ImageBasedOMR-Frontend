import { useState, useRef } from 'react';
import { FiCheck, FiX, FiTrash2, FiPlus, FiCheckCircle } from 'react-icons/fi';
import { TbCoins } from 'react-icons/tb';
import { useLocation, useNavigate } from 'react-router-dom';
import PricingCard from './PricingCard';
import SuperAdminComparePlanConfigurator, { createInitialComparePlanDetails } from './SuperAdminComparePlan';
import { addPackage, updatePackage } from '../../../services/api/package';
import toast from 'react-hot-toast';

// Default sample features per plan type when no custom text has been typed yet
const DEFAULT_FEATURES_BY_TYPE = {
    standard: [
        { text: 'Scan up to 50 OMR sheets/month', included: true },
        { text: 'Automatic answer detection', included: true },
        { text: 'Exports results to PDF', included: true },
        { text: 'Email Support', included: true },
        { text: 'Export Excel', included: false },
    ],
    featured: [
        { text: 'Priority Support', included: true },
        { text: 'Multi-user access', included: true },
        { text: 'Advanced analytics & reports', included: true },
        { text: 'Excel & PDF exports', included: true },
        { text: 'AI-powered accuracy', included: true },
    ],
    accent: [
        { text: 'Unlimited OMR sheet scans', included: true },
        { text: 'Dedicated account manager', included: true },
        { text: 'Custom API & ERP webhooks', included: true },
        { text: 'White-label PDF & Excel reports', included: true },
        { text: '99.9% SLA Uptime Guarantee', included: true },
    ],
};

// Plan Type Card Metadata
const PLAN_TYPE_OPTIONS = [
    {
        id: 'standard',
        title: 'Standard',
        subtitle: 'Regular card layout',
    },
    {
        id: 'featured',
        title: 'Featured',
        subtitle: 'Highlighted card layout',
    },
    {
        id: 'accent',
        title: 'Accent',
        subtitle: 'Alternate card layout',
    },
];

const getPackageFeatures = (packageData) => {
    const packageFeatures = packageData?.buttlePints ?? packageData?.bulletPoints ?? packageData?.packageList;
    return Array.isArray(packageFeatures) ? packageFeatures : [];
};

const getComparePlanDetails = (packageData) => {
    const initialDetails = createInitialComparePlanDetails();
    const encodedValues = { A: [], B: [], C: [] };

    if (typeof packageData?.comparison === 'string') {
        packageData.comparison.split(',').forEach((entry) => {
            const match = entry.trim().match(/^([ABC])([01])$/);
            if (match) encodedValues[match[1]].push(match[2] === '1');
        });
    }

    const compareToggles = {
        scanning: initialDetails.compareToggles.scanning.map((item, index) => ({
            ...item,
            value: encodedValues.A[index] ?? item.value,
        })),
        export: initialDetails.compareToggles.export.map((item, index) => ({
            ...item,
            value: encodedValues.B[index] ?? item.value,
        })),
        support: initialDetails.compareToggles.support.map((item, index) => ({
            ...item,
            value: encodedValues.C[index] ?? item.value,
        })),
    };

    return {
        ...initialDetails,
        monthlyCreditLimit: String(packageData?.creditLimit ?? initialDetails.monthlyCreditLimit),
        compareToggles,
    };
};

export default function CreatePackage() {
    const location = useLocation();
    const navigate = useNavigate();
    const packageToEdit = location.state?.packageData ?? null;
    const isEditMode = Boolean(packageToEdit);
    const rawPlanType = String(packageToEdit?.designType ?? packageToEdit?.desginType ?? 'standard').toLowerCase();
    const initialPlanType = PLAN_TYPE_OPTIONS.some((option) => option.id === rawPlanType)
        ? rawPlanType
        : 'standard';

    // Form states
    const [planName, setPlanName] = useState(() => packageToEdit?.packageName ?? '');
    const [caption, setCaption] = useState(() => packageToEdit?.subHeading ?? '');
    const [planType, setPlanType] = useState(initialPlanType); // 'standard' | 'featured' | 'accent'
    const [price, setPrice] = useState(() => (
        packageToEdit?.amount == null ? '' : String(packageToEdit.amount)
    ));
    const [credits, setCredits] = useState(() => (
        packageToEdit?.creditLimit == null ? '' : String(packageToEdit.creditLimit)
    ));
    const [buttonName, setButtonName] = useState(() => (
        packageToEdit?.buttonName ?? packageToEdit?.buttonDesign ?? ''
    ));

    // Dynamic Plan Features list (matches screenshot: 2 active green-checked rows + 1 neutral row)
    const [features, setFeatures] = useState(() => {
        if (isEditMode) {
            return getPackageFeatures(packageToEdit).map((feature, index) => ({
                id: index + 1,
                text: feature.buttlePints ?? feature.bulletPoints ?? feature.text ?? '',
                status: feature.isChecked === true || feature.included === true ? 'included' : 'excluded',
            }));
        }
        return [
            { id: 1, text: '', status: 'included' },
            { id: 2, text: '', status: 'included' },
            { id: 3, text: '', status: 'neutral' },
        ];
    });
    const nextFeatureIdRef = useRef(features.length + 1);
    const featureInputsRef = useRef({});
    const [comparePlanDetails, setComparePlanDetails] = useState(
        () => getComparePlanDetails(packageToEdit)
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const comparePlanConfiguratorValue = {
        ...comparePlanDetails,
        monthlyCreditLimit: credits,
    };

    // Add a new feature input row
    const handleAddFeature = () => {
        const newId = nextFeatureIdRef.current++;
        setFeatures((prev) => [...prev, { id: newId, text: '', status: 'included' }]);
        setTimeout(() => {
            featureInputsRef.current[newId]?.focus();
        }, 30);
    };

    // Edit feature text (promotes neutral row to active/included on input)
    const handleFeatureTextChange = (id, value) => {
        setFeatures((prev) =>
            prev.map((item) => {
                if (item.id !== id) return item;
                const promotedStatus =
                    item.status === 'neutral' && value.trim() !== '' ? 'included' : item.status;
                return { ...item, text: value, status: promotedStatus };
            })
        );
    };

    // Toggle feature status between included (green check) and excluded (red cross)
    const handleToggleFeatureStatus = (id) => {
        setFeatures((prev) =>
            prev.map((item) => {
                if (item.id !== id) return item;
                const nextStatus = item.status === 'included' ? 'excluded' : 'included';
                return { ...item, status: nextStatus };
            })
        );
    };

    // Delete a feature row
    const handleDeleteFeature = (id) => {
        setFeatures((prev) => prev.filter((item) => item.id !== id));
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting) return;

        const numericPrice = Number(price);
        const numericCredits = Number(credits);
        if (!planName.trim() || !caption.trim() || price.trim() === '' || credits.trim() === '') {
            toast.error('Please complete all required plan fields.');
            return;
        }
        if (!Number.isFinite(numericPrice) || numericPrice < 0 || !Number.isFinite(numericCredits) || numericCredits < 0) {
            toast.error('Price and credits must be valid non-negative numbers.');
            return;
        }

        const packageId = packageToEdit?.packId ?? packageToEdit?.packageId;
        if (isEditMode && packageId == null) {
            toast.error('Package ID is missing.');
            return;
        }

        const comparison = [
            ['A', comparePlanDetails.compareToggles.scanning],
            ['B', comparePlanDetails.compareToggles.export],
            ['C', comparePlanDetails.compareToggles.support],
        ].flatMap(([prefix, items]) =>
            items.map((item) => `${prefix}${item.value === true ? 1 : 0}`)
        ).join(',');

        const payload = {
            packageName: planName.trim(),
            subHeading: caption.trim(),
            designType: planType,
            amount: numericPrice,
            creditLimit: numericCredits,
            buttonDesign: buttonName.trim() || (
                planType === 'standard'
                    ? 'Button Name'
                    : planType === 'featured'
                        ? 'Upgrade Pro'
                        : 'Get Enterprise'
            ),
            packageList: previewChecklist.map((feature) => ({
                bulletPoints: feature.text,
                isChecked: feature.included,
            })),
            comparison,
        };

        setIsSubmitting(true);
        try {
            const response = isEditMode
                ? await updatePackage({ ...payload, packId: packageId })
                : await addPackage(payload);
            const displayName = planName.trim();
            toast.success(
                typeof response.data?.message === 'string'
                    ? response.data.message
                    : isEditMode
                        ? `"${displayName}" updated successfully!`
                        : `"${displayName}" (${planType.toUpperCase()} layout) created successfully!`
            );
            navigate('/app/subscription');
        } catch (error) {
            const responseMessage = error?.response?.data?.message;
            toast.error(
                typeof responseMessage === 'string'
                    ? responseMessage
                    : error?.message || `Failed to ${isEditMode ? 'update' : 'create'} the subscription plan.`
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Compute live preview values
    const previewTitle = planName.trim() || 'Plan Name';
    const previewCaption = caption.trim() || 'Lorem Ipsum is simply dummy text indust...';
    const previewPrice = price.trim() !== '' && !Number.isNaN(Number(price)) ? Number(price).toLocaleString('en-IN') : '0';
    const previewCredits = credits.trim() !== '' ? credits.trim() : '0';

    // Use custom typed features if any exist; otherwise fall back to plan-type sample features
    const filledCustomFeatures = features.filter((f) => f.text.trim() !== '');
    const previewChecklist =
        filledCustomFeatures.length > 0
            ? filledCustomFeatures.map((f) => ({
                text: f.text.trim(),
                included: f.status !== 'excluded',
            }))
            : isEditMode
                ? []
                : DEFAULT_FEATURES_BY_TYPE[planType];

    const previewCardStyle = {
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
            cardBg: 'bg-black   ',
            borderColor: 'border-slate-200',
            isPopular: false,
        },
    }[planType];

    return (
        <div
            className="min-h-screen w-full bg-white text-slate-800 antialiased selection:bg-blue-100 selection:text-blue-900"
            style={{ fontFamily: 'Outfit, sans-serif' }}
        >
            {/* Inline style to hide numeric input spin arrows for crisp UI */}
            <style>{`
                input[type='number']::-webkit-inner-spin-button,
                input[type='number']::-webkit-outer-spin-button {
                    -webkit-appearance: none;
                    margin: 0;
                }
                input[type='number'] {
                    -moz-appearance: textfield;
                }
            `}</style>

            <main className="w-full">
                {/* Mobile, Tablet & Laptop (up to <1280px): stacked layout. Above Laptop (xl: 1280px+): side-by-side 12-col layout */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 xl:gap-10 items-start">
                    <section className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8">
                        {/* Top Header */}
                        <div className="flex items-start justify-between gap-4 mb-6">
                            <div>
                                <h1 className="text-[19px] tracking-normal sm:text-[20px] font-semibold text-slate-900">
                                    {isEditMode ? 'Edit Subscription' : 'Create Subscription'}
                                </h1>
                                <p className="text-[13px] text-slate-500 mt-0.5">
                                    {isEditMode
                                        ? 'Update the details of this subscription plan.'
                                        : 'Add a new subscription plan for your users.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className="text-[13px] font-medium text-slate-500 hover:text-slate-800 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                                Back
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                            {/* Plan Name */}
                            <div>
                                <label htmlFor="plan-name"
                                    className="block text-[13px] font-semibold text-slate-700 mb-1.5"                                >
                                    Plan Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="plan-name"
                                    type="text"
                                    value={planName}
                                    onChange={(e) => setPlanName(e.target.value)}
                                    placeholder="Enter the plan name"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                                />
                            </div>

                            {/* Caption */}
                            <div>
                                <label htmlFor="plan-caption"
                                    className="block text-[13px] font-semibold text-slate-700 mb-1.5"                                >
                                    Caption <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="plan-caption"
                                    type="text"
                                    value={caption}
                                    onChange={(e) => setCaption(e.target.value)}
                                    placeholder="Enter the caption"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                                />
                            </div>

                            {/* Plan Type Selector (3 Cards) */}
                            <div>
                                <label className="block text-[13px] font-semibold text-slate-700 mb-2">
                                    Plan Type
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {PLAN_TYPE_OPTIONS.map((option) => {
                                        const isSelected = planType === option.id;
                                        return (
                                            <button
                                                key={option.id}
                                                type="button"
                                                onClick={() => setPlanType(option.id)}
                                                className={`relative flex items-center justify-between text-left rounded-xl border px-4 py-3.5 transition-all cursor-pointer focus:outline-none ${isSelected
                                                    ? 'bg-[#EFF4FF] border-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.06)]'
                                                    : 'hover:bg-[#EFF4FF] border-slate-200 hover:border-slate-300'
                                                    }`}
                                            >
                                                <div>
                                                    <div
                                                        className={`text-[14px] font-semibold ${isSelected ? 'text-[#1E40AF]' : 'text-slate-800'
                                                            }`}
                                                    >
                                                        {option.title}
                                                    </div>
                                                    <div
                                                        className={`text-[11.5px] mt-0.5 ${isSelected ? 'text-[#3B82F6]' : 'text-slate-500'
                                                            }`}
                                                    >
                                                        {option.subtitle}
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <FiCheckCircle className="w-5 h-5 text-[#2563EB] flex-shrink-0" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Price & Credits 2-Column Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Price */}
                                <div>
                                    <label
                                        htmlFor="plan-price"
                                        className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                                    >
                                        Price <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative flex items-center">
                                        <span className="absolute left-3.5 text-slate-400 text-sm font-medium select-none">
                                            ₹
                                        </span>
                                        <input
                                            id="plan-price"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={5}
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 5))}
                                            placeholder="Enter amount"
                                            className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3.5 py-2.5 text-[13.5px] text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                                        />
                                    </div>
                                </div>

                                {/* Credits */}
                                <div>
                                    <label
                                        htmlFor="plan-credits"
                                        className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                                    >
                                        Credits <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative flex items-center">
                                        <TbCoins className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                                        <input
                                            id="plan-credits"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={8}
                                            value={credits}
                                            onChange={(e) => setCredits(e.target.value.replace(/\D/g, '').slice(0, 8))}
                                            placeholder="Enter credits"
                                            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 py-2.5 text-[13.5px] text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Button Name */}
                            <div>
                                <label
                                    htmlFor="plan-btn-name"
                                    className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                                >
                                    Button Name
                                </label>
                                <input
                                    id="plan-btn-name"
                                    type="text"
                                    value={buttonName}
                                    onChange={(e) => setButtonName(e.target.value)}
                                    placeholder="e.g. current plan, upgrade pro,"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                                />
                            </div>

                            {/* Plan Features Section */}
                            <div className="bg-[#F4F7FE] rounded-xl p-5 border border-blue-100/70">
                                <div className="mb-3">
                                    <h2 className="text-[13.5px] font-bold text-slate-800">Plan Features</h2>
                                    <p className="text-[12px] text-slate-500 mt-0.5">
                                        Add features highlights for this plan.
                                    </p>
                                </div>

                                <div className="space-y-2.5 max-h-[245px] overflow-y-auto scrollbar-thin pr-1">
                                    {features.map((feat) => {
                                        const isActive = feat.status === 'included' || feat.status === 'excluded';
                                        return (
                                            <div
                                                key={feat.id}
                                                className={`bg-white border rounded-lg px-3.5 py-2.5 flex items-center gap-3 transition-all ${isActive
                                                    ? 'border-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.06)]'
                                                    : 'border-slate-200'
                                                    }`}
                                            >
                                                {feat.status === 'included' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleFeatureStatus(feat.id)}
                                                        title="Included (click to toggle excluded)"
                                                        className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center flex-shrink-0 hover:opacity-90 transition cursor-pointer"
                                                    >
                                                        <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                                                    </button>
                                                )}
                                                {feat.status === 'excluded' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleFeatureStatus(feat.id)}
                                                        title="Excluded (click to toggle included)"
                                                        className="w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center flex-shrink-0 hover:opacity-90 transition cursor-pointer"
                                                    >
                                                        <FiX className="w-2.5 h-2.5 stroke-[3]" />
                                                    </button>
                                                )}
                                                {feat.status === 'neutral' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleFeatureStatus(feat.id)}
                                                        title="Activate feature status"
                                                        className="w-4 h-4 rounded-full border border-slate-300 text-slate-300 hover:border-[#2563EB] flex items-center justify-center flex-shrink-0 transition cursor-pointer"
                                                    />
                                                )}

                                                <input
                                                    ref={(el) => {
                                                        featureInputsRef.current[feat.id] = el;
                                                    }}
                                                    type="text"
                                                    value={feat.text}
                                                    onChange={(e) => handleFeatureTextChange(feat.id, e.target.value)}
                                                    placeholder="Features Name"
                                                    className="w-full text-[13px] text-slate-700 placeholder-slate-400 bg-transparent focus:outline-none"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteFeature(feat.id)}
                                                    aria-label="Delete feature"
                                                    className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-md hover:bg-slate-50 flex-shrink-0 cursor-pointer"
                                                >
                                                    <FiTrash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* + Add Features Button */}
                                <button
                                    type="button"
                                    onClick={handleAddFeature}
                                    className="mt-3 w-full flex items-center justify-center gap-1.5 border border-[#2563EB] text-[#2563EB] bg-white hover:bg-blue-50 rounded-lg py-2.5 text-[13px] font-medium transition-colors cursor-pointer"
                                >
                                    <FiPlus className="w-4 h-4 stroke-[2.2]" />
                                    <span>Add Features</span>
                                </button>
                            </div>

                            <SuperAdminComparePlanConfigurator
                                value={comparePlanConfiguratorValue}
                                onChange={(nextDetails) =>
                                    setComparePlanDetails((currentDetails) => ({
                                        ...currentDetails,
                                        compareToggles: nextDetails.compareToggles,
                                    }))
                                }
                            />

                            {/* Footer Action Buttons */}
                            <div className="pt-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => toast('Draft changes discarded.')}
                                    className="bg-[#F1F5F9] hover:bg-slate-200/80 text-slate-600 rounded-lg px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg px-6 py-2.5 text-[13px] font-semibold shadow-sm transition-colors cursor-pointer"
                                >
                                    {isSubmitting
                                        ? isEditMode ? 'Updating Plan...' : 'Creating Plan...'
                                        : isEditMode ? 'Update Plan' : 'Create Plan'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* RIGHT COLUMN: Stacked on mobile/tablet/laptop (<1280px), sticky sidebar above laptop (xl: 1280px+) */}
                    <aside className="xl:col-span-4 xl:sticky xl:top-6 flex flex-col items-center xl:items-stretch">
                        {/* Mobile/Tablet/Laptop Live Preview Header Pill */}
                        <div className="w-full max-w-[380px] xl:max-w-none flex items-center justify-between xl:hidden mb-3 px-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Live Card Preview
                            </span>
                            <span className="text-xs font-semibold text-[#2563EB] bg-[#EFF4FF] px-2.5 py-0.5 rounded-full capitalize">
                                {planType} Layout
                            </span>
                        </div>

                        {/* Centered up to 380px on stacked viewports; full sidebar column width above laptop (xl:) */}
                        <div className="w-full max-w-[380px] xl:max-w-[360px] mx-auto transition-all duration-300">
                            <PricingCard
                                title={previewTitle}
                                subtitle={previewCaption}
                                price={`₹ ${previewPrice}`}
                                credits={`${previewCredits} Credits`}
                                features={previewChecklist.map((item) => ({
                                    text: item.text,
                                    negative: !item.included,
                                }))}
                                isPopular={previewCardStyle.isPopular}
                                isCurrent={false}
                                cardBg={previewCardStyle.cardBg}
                                borderColor={previewCardStyle.borderColor}
                                buttonLabel={
                                    buttonName.trim() ||
                                    (planType === 'standard'
                                        ? 'Button Name'
                                        : planType === 'featured'
                                            ? 'Upgrade Pro'
                                            : 'Get Enterprise')
                                }
                                variant={planType}
                            />
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}