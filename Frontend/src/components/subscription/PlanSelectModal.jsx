import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Crown, CheckCircle } from 'lucide-react'
import { requestSubscription } from '../../redux/actions/subscriptionActions'
import toast from 'react-hot-toast'

const PLANS = [
    { key: 'ONE_MONTH',    label: '1 Month',  desc: '30 days access' },
    { key: 'THREE_MONTHS', label: '3 Months', desc: '90 days access' },
    { key: 'SIX_MONTHS',   label: '6 Months', desc: '180 days access' },
    { key: 'ONE_YEAR',     label: '1 Year',   desc: '365 days access' },
]

export default function PlanSelectModal({ onClose, onRequested }) {
    const dispatch = useDispatch()
    const [selected, setSelected] = useState(null)
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)

    const handleSubmit = async () => {
        if (!selected) return
        setLoading(true)
        try {
            await dispatch(requestSubscription(selected))
            setSuccess(true)
        } catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to submit request'
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden"
            >
                {success ? (
                    <div className="p-10 text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                            <CheckCircle size={32} className="text-green-600" />
                        </div>
                        <h3 className="text-xl font-black text-gray-900">Request Submitted!</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">
                            Admin will review your request and share an OTP with you via WhatsApp or call.
                            Once you receive it, click <strong>"I Have My OTP"</strong> to activate.
                        </p>
                        <button
                            onClick={onRequested}
                            className="w-full py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest"
                        >
                            Got it
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bg-gradient-to-br from-[#1a3c8f] to-[#2563eb] p-6 text-white relative">
                            <button onClick={onClose} className="absolute top-4 right-4 p-1.5 bg-white/20 rounded-full hover:bg-white/30 transition">
                                <X size={16} />
                            </button>
                            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-3 border border-white/30">
                                <Crown size={24} />
                            </div>
                            <h2 className="text-xl font-black uppercase tracking-tight">Choose Your Plan</h2>
                            <p className="text-blue-100 text-[10px] font-bold uppercase tracking-widest mt-1 opacity-80">
                                Admin will activate your access manually
                            </p>
                        </div>

                        <div className="p-6 space-y-5">
                            <div className="grid grid-cols-2 gap-3">
                                {PLANS.map(plan => (
                                    <button
                                        key={plan.key}
                                        onClick={() => setSelected(plan.key)}
                                        className={`p-4 rounded-2xl border-2 text-left transition-all ${
                                            selected === plan.key
                                                ? 'border-[#1a3c8f] bg-blue-50'
                                                : 'border-gray-100 hover:border-blue-200 bg-gray-50'
                                        }`}
                                    >
                                        <div className="font-black text-gray-900 text-sm">{plan.label}</div>
                                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">{plan.desc}</div>
                                    </button>
                                ))}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 border-2 border-gray-100 rounded-xl text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={!selected || loading}
                                    className="flex-1 py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-40 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20"
                                >
                                    {loading ? 'Submitting...' : 'Request Access'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </motion.div>
        </div>
    )
}
