import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AnimatePresence } from 'framer-motion'
import { Lock, Crown, Clock, KeyRound } from 'lucide-react'
import { fetchSubscriptionStatus } from '../../redux/actions/subscriptionActions'
import PlanSelectModal from './PlanSelectModal'
import OtpActivateModal from './OtpActivateModal'

export default function LockedPanel({ children, featureName }) {
    const dispatch = useDispatch()
    const { status, loading } = useSelector(s => s.subscription)
    const { isAuthenticated } = useSelector(s => s.auth)

    const [showPlanModal, setShowPlanModal] = useState(false)
    const [showOtpModal, setShowOtpModal] = useState(false)

    useEffect(() => {
        if (isAuthenticated) {
            dispatch(fetchSubscriptionStatus())
        }
    }, [dispatch, isAuthenticated])

    // Fully unlocked
    if (status === 'ACTIVE') return children

    if (loading) return (
        <div className="flex h-64 items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#1a3c8f] border-t-transparent rounded-full animate-spin" />
        </div>
    )

    return (
        <div className="relative min-h-[400px]">
            {/* Blurred preview */}
            <div className="pointer-events-none select-none blur-sm opacity-30 overflow-hidden max-h-[400px]">
                {children}
            </div>

            {/* Lock overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                <div className="bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 p-10 text-center max-w-sm mx-4 space-y-5">
                    <div className="w-16 h-16 bg-[#1a3c8f]/10 rounded-2xl flex items-center justify-center mx-auto">
                        <Lock size={28} className="text-[#1a3c8f]" />
                    </div>

                    <div>
                        <h3 className="text-lg font-black text-gray-900 tracking-tight">{featureName} is Premium</h3>
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">
                            {status === 'EXPIRED' ? 'Your plan has expired' : 'Activate a royalty plan to unlock'}
                        </p>
                    </div>

                    {(status === 'NONE' || status === 'EXPIRED') && (
                        <button
                            onClick={() => setShowPlanModal(true)}
                            className="w-full py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20"
                        >
                            <Crown size={14} />
                            {status === 'EXPIRED' ? 'Renew Plan' : 'Activate Premium'}
                        </button>
                    )}

                    {status === 'PENDING' && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 justify-center text-yellow-600 bg-yellow-50 rounded-xl py-2.5 px-4">
                                <Clock size={14} />
                                <span className="text-xs font-black uppercase tracking-wider">Request Pending — Awaiting Admin</span>
                            </div>
                            <button
                                onClick={() => setShowOtpModal(true)}
                                className="w-full py-3 bg-green-600 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-green-700 transition shadow-lg shadow-green-600/20"
                            >
                                <KeyRound size={14} />
                                I Have My OTP — Activate Now
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showPlanModal && (
                    <PlanSelectModal
                        onClose={() => setShowPlanModal(false)}
                        onRequested={() => setShowPlanModal(false)}
                    />
                )}
                {showOtpModal && (
                    <OtpActivateModal onClose={() => setShowOtpModal(false)} />
                )}
            </AnimatePresence>
        </div>
    )
}
