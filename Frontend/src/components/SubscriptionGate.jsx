import { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Crown, KeyRound, Clock, Lock, X, CheckCircle, Loader2, Copy } from 'lucide-react'
import { fetchSubscriptionStatus, requestSubscription, verifySubscriptionOtp } from '../redux/actions/subscriptionActions'
import { setSubscription } from '../redux/slices/subscriptionSlice'
import socket from '../utils/socket'
import toast from 'react-hot-toast'

// Routes that require an active subscription
const PREMIUM_ROUTES = [
    '/saved',
    '/jobs',
    '/recruiter/post-job',
    '/recruiter/manage-jobs',
    '/recruiter/view-job',
    '/recruiter/edit-job',
    '/recruiter/applicants',
]

const PLAN_OPTIONS = [
    { key: 'ONE_MONTH',    label: '1 Month',  sub: '30 days' },
    { key: 'THREE_MONTHS', label: '3 Months', sub: '90 days' },
    { key: 'SIX_MONTHS',   label: '6 Months', sub: '180 days' },
    { key: 'ONE_YEAR',     label: '1 Year',   sub: '365 days' },
]

// step: 'plan' | 'pending' | 'otp' | 'success'
export default function SubscriptionGate() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()
    const { user, isAuthenticated } = useSelector(s => s.auth)
    const { status } = useSelector(s => s.subscription)

    const [open, setOpen] = useState(false)
    const [step, setStep] = useState('plan') // plan | pending | otp | success
    const [selectedPlan, setSelectedPlan] = useState(null)
    const [otp, setOtp] = useState(['', '', '', '', '', ''])
    const [otpError, setOtpError] = useState('')
    const [loading, setLoading] = useState(false)
    const [otpReady, setOtpReady] = useState(false) // WebSocket told us OTP is ready
    const inputs = useRef([])
    const blockedPath = useRef(null)

    // Fetch subscription status on mount
    useEffect(() => {
        if (isAuthenticated && user && (user.role === 'CANDIDATE' || user.role === 'RECRUITER')) {
            dispatch(fetchSubscriptionStatus())
        }
    }, [isAuthenticated, user?.id])

    // WebSocket: listen for OTP ready + subscription activated + rejected
    useEffect(() => {
        if (!isAuthenticated) return

        socket.on('subscriptionOtpReady', () => {
            setOtpReady(true)
            dispatch(fetchSubscriptionStatus())
            toast('🔔 Admin has generated your OTP! Enter it to activate.', { duration: 6000 })
            // Auto-open OTP step if gate is already open
            setStep('otp')
            setOpen(true)
        })

        socket.on('subscriptionActivated', () => {
            dispatch(fetchSubscriptionStatus())
        })

        socket.on('subscriptionRejected', () => {
            dispatch(setSubscription({ status: 'NONE', subscription: null }))
            toast.error('Your subscription request was rejected. Please contact admin.')
            setStep('plan')
            setOpen(true)
        })

        return () => {
            socket.off('subscriptionOtpReady')
            socket.off('subscriptionActivated')
            socket.off('subscriptionRejected')
        }
    }, [isAuthenticated])

    // Intercept navigation to premium routes
    useEffect(() => {
        if (!isAuthenticated || !user) return
        if (user.role === 'ADMIN') return
        if (status === 'ACTIVE') return

        const isPremiumRoute = PREMIUM_ROUTES.some(r => location.pathname.startsWith(r))
        if (!isPremiumRoute) return

        // Block and show gate
        blockedPath.current = location.pathname
        navigate(user.role === 'CANDIDATE' ? '/profile' : '/recruiter/profile', { replace: true })

        if (status === 'PENDING') {
            setStep(otpReady ? 'otp' : 'pending')
        } else {
            setStep('plan')
        }
        setOpen(true)
    }, [location.pathname, status, isAuthenticated])

    // Sync step with status changes
    useEffect(() => {
        if (status === 'ACTIVE') {
            if (open) {
                setStep('success')
                setTimeout(() => {
                    setOpen(false)
                    if (blockedPath.current) {
                        navigate(blockedPath.current)
                        blockedPath.current = null
                    }
                }, 1800)
            }
        } else if (status === 'PENDING' && open) {
            if (otpReady) setStep('otp')
            else setStep('pending')
        }
    }, [status])

    const handleRequestPlan = async () => {
        if (!selectedPlan) return
        setLoading(true)
        try {
            await dispatch(requestSubscription(selectedPlan))
            setStep('pending')
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to submit request')
        } finally {
            setLoading(false)
        }
    }

    const handleOtpChange = (val, idx) => {
        if (!/^\d?$/.test(val)) return
        const next = [...otp]
        next[idx] = val
        setOtp(next)
        if (val && idx < 5) inputs.current[idx + 1]?.focus()
    }

    const handleOtpKeyDown = (e, idx) => {
        if (e.key === 'Backspace' && !otp[idx] && idx > 0) inputs.current[idx - 1]?.focus()
    }

    const handleOtpPaste = (e) => {
        e.preventDefault()
        const data = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
        if (data.length === 6) {
            setOtp(data.split(''))
            inputs.current[5]?.focus()
        }
    }

    const handleVerifyOtp = async () => {
        const code = otp.join('')
        if (code.length < 6) return setOtpError('Please enter the complete 6-digit OTP')
        setLoading(true)
        setOtpError('')
        try {
            await dispatch(verifySubscriptionOtp(code))
            setStep('success')
            toast.success('Premium activated!')
            setTimeout(() => {
                setOpen(false)
                if (blockedPath.current) {
                    navigate(blockedPath.current)
                    blockedPath.current = null
                }
            }, 1800)
        } catch (err) {
            const msg = err?.response?.data?.message || 'Invalid OTP. Please try again.'
            setOtpError(msg)
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }

    const handleClose = () => {
        setOpen(false)
        blockedPath.current = null
    }

    if (!open) return null

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="bg-gradient-to-br from-[#1a3c8f] to-[#2563eb] p-6 text-white relative">
                        {step !== 'success' && (
                            <button
                                onClick={handleClose}
                                className="absolute top-4 right-4 p-1.5 bg-white/20 rounded-full hover:bg-white/30 transition"
                            >
                                <X size={16} />
                            </button>
                        )}
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-3 border border-white/30">
                            {step === 'plan'    && <Crown size={24} />}
                            {step === 'pending' && <Clock size={24} />}
                            {step === 'otp'     && <KeyRound size={24} />}
                            {step === 'success' && <CheckCircle size={24} />}
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight">
                            {step === 'plan'    && 'Premium Required'}
                            {step === 'pending' && 'Request Submitted'}
                            {step === 'otp'     && 'Enter Activation OTP'}
                            {step === 'success' && 'Access Unlocked!'}
                        </h2>
                        <p className="text-blue-100 text-[10px] font-bold uppercase tracking-widest mt-1 opacity-80">
                            {step === 'plan'    && 'Select a plan to continue'}
                            {step === 'pending' && 'Waiting for admin approval'}
                            {step === 'otp'     && '6-digit code from admin'}
                            {step === 'success' && 'Redirecting you now...'}
                        </p>
                    </div>

                    <div className="p-6">
                        {/* ── STEP: Plan Selection ── */}
                        {step === 'plan' && (
                            <div className="space-y-5">
                                <p className="text-sm text-gray-500 font-medium">
                                    This feature requires an active subscription. Select a plan and admin will activate your access.
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    {PLAN_OPTIONS.map(plan => (
                                        <button
                                            key={plan.key}
                                            onClick={() => setSelectedPlan(plan.key)}
                                            className={`p-4 rounded-2xl border-2 text-left transition-all ${
                                                selectedPlan === plan.key
                                                    ? 'border-[#1a3c8f] bg-blue-50'
                                                    : 'border-gray-100 hover:border-blue-200 bg-gray-50'
                                            }`}
                                        >
                                            <div className="font-black text-gray-900 text-sm">{plan.label}</div>
                                            <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">{plan.sub}</div>
                                        </button>
                                    ))}
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleClose}
                                        className="flex-1 py-3 border-2 border-gray-100 rounded-xl text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleRequestPlan}
                                        disabled={!selectedPlan || loading}
                                        className="flex-1 py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-40 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                                    >
                                        {loading ? <Loader2 size={14} className="animate-spin" /> : 'Request Access'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ── STEP: Pending ── */}
                        {step === 'pending' && (
                            <div className="space-y-5 text-center">
                                <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-5">
                                    <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <Clock size={24} className="text-yellow-600" />
                                    </div>
                                    <p className="text-yellow-800 font-black text-sm">Your request is pending</p>
                                    <p className="text-yellow-600 text-xs mt-1 font-medium">
                                        Admin will review and generate your OTP. You'll be notified automatically.
                                    </p>
                                </div>
                                <p className="text-gray-400 text-xs font-medium">
                                    Once admin generates your OTP, this dialog will automatically switch to OTP entry.
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleClose}
                                        className="flex-1 py-3 border-2 border-gray-100 rounded-xl text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition"
                                    >
                                        Close
                                    </button>
                                    <button
                                        onClick={() => setStep('otp')}
                                        className="flex-1 py-3 bg-green-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-green-700 transition shadow-lg shadow-green-600/20 flex items-center justify-center gap-2"
                                    >
                                        <KeyRound size={12} /> I Have OTP
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ── STEP: OTP Entry ── */}
                        {step === 'otp' && (
                            <div className="space-y-5">
                                {otpReady && (
                                    <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 text-green-700 text-xs font-bold text-center">
                                        ✓ Admin has generated your OTP — enter it below
                                    </div>
                                )}
                                <div className="flex gap-2 justify-between">
                                    {otp.map((digit, idx) => (
                                        <input
                                            key={idx}
                                            ref={el => inputs.current[idx] = el}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={e => handleOtpChange(e.target.value, idx)}
                                            onKeyDown={e => handleOtpKeyDown(e, idx)}
                                            onPaste={handleOtpPaste}
                                            className="w-full h-12 text-center text-xl font-black bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-[#1a3c8f] focus:bg-white focus:ring-4 focus:ring-blue-50 outline-none transition-all text-[#1a3c8f]"
                                        />
                                    ))}
                                </div>
                                {otpError && (
                                    <p className="text-red-500 text-xs font-bold text-center">{otpError}</p>
                                )}
                                <button
                                    onClick={handleVerifyOtp}
                                    disabled={loading || otp.some(d => !d)}
                                    className="w-full py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-40 flex items-center justify-center gap-2 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20"
                                >
                                    {loading ? <Loader2 size={14} className="animate-spin" /> : 'Activate Premium'}
                                </button>
                                <button
                                    onClick={() => setStep('pending')}
                                    className="w-full py-2 text-gray-400 font-black text-xs uppercase tracking-widest hover:text-gray-600 transition"
                                >
                                    ← Back
                                </button>
                            </div>
                        )}

                        {/* ── STEP: Success ── */}
                        {step === 'success' && (
                            <div className="text-center space-y-4 py-4">
                                <div className="text-5xl">🎉</div>
                                <h3 className="text-xl font-black text-gray-900">Premium Activated!</h3>
                                <p className="text-gray-400 text-sm">Redirecting you to your destination...</p>
                                <div className="w-8 h-8 border-4 border-[#1a3c8f] border-t-transparent rounded-full animate-spin mx-auto" />
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    )
}
