import { useState, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { motion } from 'framer-motion'
import { X, KeyRound, Loader2 } from 'lucide-react'
import { verifySubscriptionOtp } from '../../redux/actions/subscriptionActions'
import toast from 'react-hot-toast'

export default function OtpActivateModal({ onClose }) {
    const dispatch = useDispatch()
    const [otp, setOtp] = useState(['', '', '', '', '', ''])
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [loading, setLoading] = useState(false)
    const inputs = useRef([])

    const handleChange = (val, idx) => {
        if (!/^\d?$/.test(val)) return
        const next = [...otp]
        next[idx] = val
        setOtp(next)
        if (val && idx < 5) inputs.current[idx + 1]?.focus()
    }

    const handleKeyDown = (e, idx) => {
        if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
            inputs.current[idx - 1]?.focus()
        }
    }

    const handlePaste = (e) => {
        e.preventDefault()
        const data = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
        if (data.length === 6) {
            setOtp(data.split(''))
            inputs.current[5]?.focus()
        }
    }

    const handleVerify = async () => {
        const code = otp.join('')
        if (code.length < 6) return setError('Please enter the complete 6-digit OTP')
        setLoading(true)
        setError('')
        try {
            await dispatch(verifySubscriptionOtp(code))
            setSuccess(true)
            toast.success('Premium access activated!')
        } catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Invalid OTP. Please try again.'
            setError(msg)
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
                className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl overflow-hidden"
            >
                {success ? (
                    <div className="p-10 text-center space-y-4">
                        <div className="text-5xl">🎉</div>
                        <h3 className="text-xl font-black text-gray-900">Premium Activated!</h3>
                        <p className="text-gray-500 text-sm">Your premium access is now active. Enjoy all features!</p>
                        <button
                            onClick={onClose}
                            className="w-full py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest"
                        >
                            Start Exploring
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bg-gradient-to-br from-[#1a3c8f] to-[#2563eb] p-6 text-white relative">
                            <button onClick={onClose} className="absolute top-4 right-4 p-1.5 bg-white/20 rounded-full hover:bg-white/30 transition">
                                <X size={16} />
                            </button>
                            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-3 border border-white/30">
                                <KeyRound size={24} />
                            </div>
                            <h2 className="text-xl font-black uppercase tracking-tight">Enter OTP</h2>
                            <p className="text-blue-100 text-[10px] font-bold uppercase tracking-widest mt-1 opacity-80">
                                6-digit code shared by admin
                            </p>
                        </div>

                        <div className="p-6 space-y-5">
                            <div className="flex gap-2 justify-between">
                                {otp.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        ref={el => inputs.current[idx] = el}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={e => handleChange(e.target.value, idx)}
                                        onKeyDown={e => handleKeyDown(e, idx)}
                                        onPaste={handlePaste}
                                        className="w-full h-12 text-center text-xl font-black bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-[#1a3c8f] focus:bg-white focus:ring-4 focus:ring-blue-50 outline-none transition-all text-[#1a3c8f]"
                                    />
                                ))}
                            </div>

                            {error && (
                                <p className="text-red-500 text-xs font-bold text-center">{error}</p>
                            )}

                            <button
                                onClick={handleVerify}
                                disabled={loading || otp.some(d => !d)}
                                className="w-full py-3 bg-[#1a3c8f] text-white rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-40 flex items-center justify-center gap-2 hover:bg-[#153275] transition shadow-lg shadow-blue-900/20"
                            >
                                {loading ? <Loader2 size={14} className="animate-spin" /> : 'Activate Premium'}
                            </button>

                            <button
                                onClick={onClose}
                                className="w-full py-3 border-2 border-gray-100 rounded-xl text-gray-500 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </motion.div>
        </div>
    )
}
