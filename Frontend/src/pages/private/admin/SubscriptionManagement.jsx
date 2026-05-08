import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Crown, KeyRound, X, Copy, RefreshCw, CheckCircle, XCircle, Clock, MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../../utils/api'
import AdminLayout from '../../../components/admin/AdminLayout'
import socket from '../../../utils/socket'

const STATUS_STYLES = {
    PENDING:  'bg-yellow-100 text-yellow-700',
    ACTIVE:   'bg-green-100 text-green-700',
    EXPIRED:  'bg-gray-100 text-gray-500',
    REJECTED: 'bg-red-100 text-red-600',
}

const PLAN_LABELS = {
    ONE_MONTH:    '1 Month',
    THREE_MONTHS: '3 Months',
    SIX_MONTHS:   '6 Months',
    ONE_YEAR:     '1 Year',
}

export default function SubscriptionManagement() {
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [otpModal, setOtpModal] = useState(null) // { subscriptionId, otp, expiresAt, userInfo }
    const [generating, setGenerating] = useState(false)

    useEffect(() => { 
        fetchRequests()

        // Auto-refresh when a user activates their subscription
        socket.on('subscriptionActivated', () => {
            fetchRequests()
            toast.success('A user just activated their subscription!')
        })

        return () => { socket.off('subscriptionActivated') }
    }, [])

    const fetchRequests = async () => {
        try {
            setLoading(true)
            const { data } = await api.get('/admin-subscriptions/list')
            setRequests(data.requests)
        } catch {
            toast.error('Failed to load subscription requests')
        } finally {
            setLoading(false)
        }
    }

    const generateOtp = async (subscriptionId, userInfo) => {
        setGenerating(true)
        try {
            const { data } = await api.post('/admin-subscriptions/generate-otp', { subscriptionId })
            setOtpModal({ subscriptionId, otp: data.otp, expiresAt: data.expiresAt, userInfo })
            toast.success('OTP generated successfully')
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to generate OTP')
        } finally {
            setGenerating(false)
        }
    }

    const rejectRequest = async (subscriptionId) => {
        try {
            await api.post('/admin-subscriptions/reject', { subscriptionId })
            setRequests(prev => prev.filter(r => r.id !== subscriptionId))
            toast.success('Subscription request rejected')
        } catch {
            toast.error('Failed to reject request')
        }
    }

    if (loading) return (
        <AdminLayout title="Subscription Management">
            <div className="flex h-64 items-center justify-center">
                <div className="w-8 h-8 border-4 border-[#1a3c8f] border-t-transparent rounded-full animate-spin" />
            </div>
        </AdminLayout>
    )

    return (
        <AdminLayout title="Subscription Management">
            <div className="mb-6">
                <h2 className="text-2xl font-extrabold text-[#0f172a]">Subscription Requests</h2>
                <p className="text-sm text-gray-500 mt-0.5">Generate OTPs and manage premium access requests</p>
            </div>

            {requests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
                    <Crown size={40} className="text-gray-200 mx-auto mb-4" />
                    <p className="text-gray-400 font-semibold">No subscription requests yet</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {requests.map((req, i) => (
                        <motion.div
                            key={req.id}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1a3c8f] to-[#2563eb] flex items-center justify-center text-white font-black text-sm shrink-0">
                                    {req.userInfo?.fullName?.charAt(0) || '?'}
                                </div>
                                <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider ${STATUS_STYLES[req.status]}`}>
                                    {req.status}
                                </span>
                            </div>

                            <h4 className="font-black text-gray-900 text-sm truncate">{req.userInfo?.fullName || 'Unknown'}</h4>
                            <p className="text-xs text-gray-400 truncate mt-0.5">{req.userInfo?.email}</p>
                            {req.userInfo?.companyName && (
                                <p className="text-xs text-[#1a3c8f] font-semibold truncate mt-0.5">{req.userInfo.companyName}</p>
                            )}

                            <div className="flex items-center gap-2 mt-3">
                                <span className="px-2.5 py-1 bg-blue-50 text-[#1a3c8f] rounded-lg text-[10px] font-black uppercase tracking-wider">
                                    {PLAN_LABELS[req.plan]}
                                </span>
                                <span className="px-2.5 py-1 bg-gray-50 text-gray-500 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                                    {req.userRole}
                                </span>
                            </div>

                            <p className="text-[10px] text-gray-400 mt-2">
                                Requested: {new Date(req.requestedAt).toLocaleDateString()}
                            </p>

                            {req.status === 'PENDING' && (
                                <div className="flex gap-2 mt-4">
                                    <button
                                        onClick={() => generateOtp(req.id, req.userInfo)}
                                        disabled={generating}
                                        className="flex-1 py-2.5 bg-[#1a3c8f] text-white rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20 active:scale-95"
                                    >
                                        <KeyRound size={12} /> Generate OTP
                                    </button>
                                    <button
                                        onClick={() => rejectRequest(req.id)}
                                        className="px-3 py-2.5 bg-red-50 text-red-500 rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-red-100 transition active:scale-95"
                                    >
                                        <XCircle size={14} />
                                    </button>
                                </div>
                            )}

                            {req.status === 'ACTIVE' && (
                                <div className="mt-4 flex items-center gap-2 text-green-600 bg-green-50 rounded-xl py-2 px-3">
                                    <CheckCircle size={14} />
                                    <span className="text-[10px] font-black uppercase tracking-wider">
                                        Active until {new Date(req.expiresAt).toLocaleDateString()}
                                    </span>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </div>
            )}

            {/* OTP Modal */}
            <AnimatePresence>
                {otpModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[2.5rem] w-full max-w-sm shadow-2xl overflow-hidden"
                        >
                            <div className="bg-gradient-to-br from-[#1a3c8f] to-[#2563eb] p-8 text-center text-white relative">
                                <button
                                    onClick={() => setOtpModal(null)}
                                    className="absolute top-4 right-4 p-1.5 bg-white/20 rounded-full hover:bg-white/30 transition"
                                >
                                    <X size={16} />
                                </button>
                                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/30">
                                    <KeyRound size={28} />
                                </div>
                                <h3 className="text-xl font-black uppercase tracking-tight">Subscription OTP</h3>
                                <p className="text-blue-100 text-[10px] font-bold uppercase tracking-widest mt-1 opacity-80">
                                    Share this with {otpModal.userInfo?.fullName}
                                </p>
                            </div>

                            <div className="p-8 space-y-5">
                                <div className="text-center">
                                    <div className="bg-slate-50 py-5 rounded-2xl border-2 border-dashed border-slate-200">
                                        <span className="text-4xl font-black text-[#1a3c8f] tracking-[0.3em]">{otpModal.otp}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                                        Expires: {new Date(otpModal.expiresAt).toLocaleTimeString()}
                                    </p>
                                </div>

                                <button
                                    onClick={() => { navigator.clipboard.writeText(otpModal.otp); toast.success('OTP copied!') }}
                                    className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition active:scale-95"
                                >
                                    <Copy size={14} /> Copy OTP
                                </button>

                                {otpModal.userInfo?.mobile && (
                                    <a
                                        href={`https://wa.me/${otpModal.userInfo.mobile}?text=Hello ${otpModal.userInfo.fullName}, your Losodhan premium activation OTP is: ${otpModal.otp}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full py-3.5 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition active:scale-95 shadow-lg shadow-green-500/20"
                                    >
                                        <MessageSquare size={14} /> Send via WhatsApp
                                    </a>
                                )}

                                <button
                                    onClick={() => generateOtp(otpModal.subscriptionId, otpModal.userInfo)}
                                    disabled={generating}
                                    className="w-full py-3.5 border-2 border-[#1a3c8f] text-[#1a3c8f] hover:bg-blue-50 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition active:scale-95"
                                >
                                    <RefreshCw size={14} className={generating ? 'animate-spin' : ''} /> Regenerate OTP
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </AdminLayout>
    )
}
