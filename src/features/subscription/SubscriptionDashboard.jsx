/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import ActivePlanBanner from './components/ActivePlanBanner';
import PricingSection from './components/PricingSection';
import ComparePlans from './components/ComparePlans';
import PurchaseHistory from './components/PurchaseHistory';
import UpgradeModal from './components/UpgradeModal';
import { DeleteModal } from '../../components/common/Delete&Submit';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { deletePackage, packageList } from '../../services/api/package';

export default function SubscriptionDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('subscription');
  const [currentPlan, setCurrentPlan] = useState('Free');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [targetPlan, setTargetPlan] = useState(null);
  const [packageToDelete, setPackageToDelete] = useState(null);
  const [isDeletingPackage, setIsDeletingPackage] = useState(false);

  const [plans, setPlans] = useState([])

  const userInfo = JSON.parse(localStorage.getItem("userData") || "{}");
  const role = String(userInfo?.role || userInfo?.userType || userInfo?.empRole || "").toLowerCase();
  const isSuperAdmin = role === "superadmin" || role === "super-admin" || role === "super admin";

  const handleUpgrade = (planName) => {
    setTargetPlan(planName);
    setShowUpgradeModal(true);
  };

  const handleEditPackage = (packageData) => {
    navigate('/app/subscription/create-package', { state: { packageData } });
  };

  const fetchPackages = useCallback(async () => {
    const { data, status } = await packageList();
    if (status !== 200) {
      throw new Error('Failed to load subscription packages.');
    }
    setPlans(Array.isArray(data?.data) ? data.data : []);
  }, []);

  useEffect(() => {
    fetchPackages().catch((error) => console.error(error));
  }, [fetchPackages]);

  console.log(plans)

  const handleDeletePackage = (packageId, packageName) => {
    if (packageId == null) {
      toast.error('Package ID is missing.');
      return;
    }
    setPackageToDelete({ id: packageId, name: packageName });
  };

  const confirmDeletePackage = async () => {
    if (!packageToDelete || isDeletingPackage) return;
    setIsDeletingPackage(true);
    try {
      const { data } = await deletePackage(packageToDelete.id);
      toast.success(
        typeof data?.message === 'string' ? data.message : 'Package deleted successfully.'
      );
      setPackageToDelete(null);
    } catch (error) {
      const responseMessage = error?.response?.data?.message;
      toast.error(
        typeof responseMessage === 'string'
          ? responseMessage
          : error?.message || 'Failed to delete the package.'
      );
      return;
    } finally {
      setIsDeletingPackage(false);
    }

    try {
      await fetchPackages();
    } catch (error) {
      console.error(error);
      toast.error('Package deleted, but the package list could not be refreshed.');
    }
  };

  const confirmUpgrade = () => {
    setCurrentPlan(targetPlan);
    setShowUpgradeModal(false);
    toast.success(`Successfully upgraded to ${targetPlan} Plan!`);
  };

  return (
    <div className="max-h-screen text-[#0F172A] antialiased font-[Outfit]">

      <main className="mx-auto">
        {activeTab === 'subscription' ? (
          <div className="space-y-5">
            {isSuperAdmin ? (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1736] via-[#102A6B] to-[#1047D5] p-6 text-white shadow-lg">
                {/* Decorative Grid / Glow Overlay */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-15"
                  style={{
                    backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />
                <div className="pointer-events-none absolute -bottom-16 -right-10 h-52 w-52 rounded-full bg-[#668BFF]/30 blur-3xl" />

                <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 backdrop-blur-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <span className="text-xs font-medium tracking-wider text-blue-100">
                        SUPER ADMIN • {plans?.length || 0} ACTIVE {plans?.length === 1 ? 'PLAN' : 'PLANS'}
                      </span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      Monetisation & Package Studio
                    </h1>

                    <p className="max-w-lg text-sm text-blue-100/80">
                      Design pricing structures, manage active subscription tiers, and roll out new packages effortlessly.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/app/subscription/create-package')}
                    className="group flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#1047D5] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-xl active:translate-y-0"
                  >
                    <span>Create New Plan</span>
                  </button>
                </div>
              </div>
            ) : (
              <ActivePlanBanner setActiveTab={setActiveTab} />
            )}
            <PricingSection
              currentPlan={currentPlan}
              plansData={plans}
              handleUpgrade={handleUpgrade}
              onEditPackage={handleEditPackage}
              onDeletePackage={handleDeletePackage}
              showHeading={!isSuperAdmin}
              isSuperAdmin={isSuperAdmin}
            />
            <ComparePlans handleUpgrade={handleUpgrade} plansData={plans} />
          </div>
        ) : (
          <PurchaseHistory setActiveTab={setActiveTab} />
        )}
      </main>

      {showUpgradeModal && (
        <UpgradeModal
          targetPlan={targetPlan}
          onClose={() => setShowUpgradeModal(false)}
          onConfirm={confirmUpgrade}
        />
      )}
      <DeleteModal
        isOpen={Boolean(packageToDelete)}
        onClose={() => setPackageToDelete(null)}
        onConfirm={confirmDeletePackage}
        title="Delete package?"
        description="Are you sure you want to delete this package?"
        itemName={packageToDelete?.name}
        isLoading={isDeletingPackage}
      />
    </div>
  );
}
