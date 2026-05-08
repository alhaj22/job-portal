import { lazy, Suspense, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'

// UI Components
const PageLoader = () => (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-[#1a3c8f] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[#1a3c8f] font-black uppercase tracking-widest text-xs animate-pulse">Loading...</p>
    </div>
)

// Public Pages
import HomePage from './pages/public/HomePage'
const JobsPage = lazy(() => import('./pages/public/JobsPage'))
const JobDetailPage = lazy(() => import('./pages/public/JobDetailPage'))
const SelectAccountPage = lazy(() => import('./pages/public/auth/SelectAccountPage'))
const CandidateLogin = lazy(() => import('./pages/public/auth/candidate/CandidateLogin'))
const CandidateSignup = lazy(() => import('./pages/public/auth/candidate/CandidateSignup'))
const CandidateForgotPassword = lazy(() => import('./pages/public/auth/candidate/CandidateForgotPassword'))
const CandidateOtpVerify = lazy(() => import('./pages/public/auth/candidate/CandidateOtpVerify'))
const CandidateResetPassword = lazy(() => import('./pages/public/auth/candidate/CandidateResetPassword'))
const RecruiterLogin = lazy(() => import('./pages/public/auth/recruiter/RecruiterLogin'))
const RecruiterSignup = lazy(() => import('./pages/public/auth/recruiter/RecruiterSignup'))
const RecruiterForgotPassword = lazy(() => import('./pages/public/auth/recruiter/RecruiterForgotPassword'))
const RecruiterOtpVerify = lazy(() => import('./pages/public/auth/recruiter/RecruiterOtpVerify'))
const RecruiterResetPassword = lazy(() => import('./pages/public/auth/recruiter/RecruiterResetPassword'))
const GoogleCallback = lazy(() => import('./pages/public/auth/GoogleCallback'))
const CompleteProfile = lazy(() => import('./pages/public/auth/CompleteProfile'))

// Setup new policy pages
const PrivacyPolicy = lazy(() => import('./pages/public/policies/PrivacyPolicy'))
const TermsAndConditions = lazy(() => import('./pages/public/policies/TermsAndConditions'))
const DataCollectionPolicy = lazy(() => import('./pages/public/policies/DataCollectionPolicy'))
const PaymentPolicy = lazy(() => import('./pages/public/policies/PaymentPolicy'))
const RefundPolicy = lazy(() => import('./pages/public/policies/RefundPolicy'))

const ContactPage = lazy(() => import('./pages/public/ContactPage'))
const AboutPage = lazy(() => import('./pages/public/AboutPage'))

// Admin Auth Pages
const AdminLogin = lazy(() => import('./pages/public/auth/admin/AdminLogin'))
const AdminForgotPassword = lazy(() => import('./pages/public/auth/admin/AdminForgotPassword'))
const AdminOtpVerify = lazy(() => import('./pages/public/auth/admin/AdminOtpVerify'))
const AdminResetPassword = lazy(() => import('./pages/public/auth/admin/AdminResetPassword'))

// Private Pages
const ProfilePage = lazy(() => import('./pages/private/ProfilePage'))
const DashboardPage = lazy(() => import('./pages/private/DashboardPage'))
const SavedJobsPage = lazy(() => import('./pages/private/SavedJobsPage'))
const CandidateInfoDetails = lazy(() => import('./pages/private/candidate/CandidateInfoDetails/CandidateInfoDetails'))
const RecruiterInfoDetails = lazy(() => import('./pages/private/recruiter/RecruiterInfoDetails/RecruiterInfoDetails'))

const PostJob = lazy(() => import('./pages/private/recruiter/PostJob/PostJob'))
const ManageJobs = lazy(() => import('./pages/private/recruiter/ManageJobs/ManageJobs'))
const EditJob = lazy(() => import('./pages/private/recruiter/EditJob/EditJob'))
const ViewJob = lazy(() => import('./pages/private/recruiter/ViewJob/ViewJob'))
const RecruiterProfile = lazy(() => import('./pages/private/recruiter/RecruiterProfile/RecruiterProfile'))

// Lazy loaded Admin Pages
const AdminDashboard = lazy(() => import('./pages/private/admin/AdminDashboard'))
const RecruiterApproval = lazy(() => import('./pages/private/admin/RecruiterApproval'))
const CandidateManagement = lazy(() => import('./pages/private/admin/CandidateManagement'))
const JobManagement = lazy(() => import('./pages/private/admin/JobManagement'))
const SkillManagement = lazy(() => import('./pages/private/admin/SkillManagement'))
const DepartmentManagement = lazy(() => import('./pages/private/admin/DepartmentManagement'))
const SubAdminManagement = lazy(() => import('./pages/private/admin/SubAdminManagement'))
const SubscriptionManagement = lazy(() => import('./pages/private/admin/SubscriptionManagement'))


// Auth Wrappers
import CandidateProtectedRoute from './components/CandidateProtectedRoute'
import RecruiterProtectedRoute from './components/RecruiterProtectedRoute'
import AdminProtectedRoute from './components/AdminProtectedRoute'
import RecruiterLayout from './components/RecruiterLayout'
import { checkAuth } from './redux/actions/authActions'
import { connectSocket, disconnectSocket } from './utils/socket'
import socket from './utils/socket'
import { authSlice } from './redux/slices/authSlice'
import VerificationOverlay from './components/VerificationOverlay'
import SubscriptionGate from './components/SubscriptionGate'

function App() {
    const dispatch = useDispatch()
    const { isCheckingAuth, user, isAuthenticated } = useSelector((state) => state.auth)

    useEffect(() => {
        dispatch(checkAuth())
    }, [dispatch])

    useEffect(() => {
        if (isAuthenticated && user) {
            connectSocket(user.id)

            socket.on('accountVerified', (data) => {
                dispatch(authSlice.actions.updateVerificationStatus(data.user))
                toast.success('Account verified successfully!')
            })

            return () => {
                socket.off('accountVerified')
                disconnectSocket()
            }
        }
    }, [isAuthenticated, user, dispatch])

    if (isCheckingAuth) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-50">
                <div className="w-12 h-12 border-4 border-[#1a3c8f] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-[#1a3c8f] font-black uppercase tracking-widest text-xs">Verifying Session...</p>
            </div>
        )
    }

    return (
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Toaster position="top-center" reverseOrder={false} />
            <VerificationOverlay />
            <SubscriptionGate />
            <Suspense fallback={<PageLoader />}>
                <Routes>
                    {/* Main App Routes */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/jobs" element={<JobsPage />} />
                    <Route path="/job/:id" element={<JobDetailPage />} />
                    
                    {/* Separate Policy Routes */}
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                    <Route path="/data-collection-policy" element={<DataCollectionPolicy />} />
                    <Route path="/payment-policy" element={<PaymentPolicy />} />
                    <Route path="/refund-policy" element={<RefundPolicy />} />

                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    
                    {/* Protected Candidate Routes */}
                    <Route element={<CandidateProtectedRoute />}>

                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="/saved" element={<SavedJobsPage />} />
                    </Route>

                    {/* Candidate Onboarding */}
                    <Route element={<CandidateProtectedRoute onlyAuth={true} />}>
                        <Route path="/candidate/complete-profile/:step?" element={<CandidateInfoDetails />} />
                    </Route>

                    {/* Protected Recruiter Routes */}
                    <Route element={<RecruiterProtectedRoute />}>
                        <Route element={<RecruiterLayout />}>
                            <Route path="/recruiter/post-job" element={<PostJob />} />
                            <Route path="/recruiter/manage-jobs" element={<ManageJobs />} />
                            <Route path="/recruiter/view-job/:id" element={<ViewJob />} />
                            <Route path="/recruiter/edit-job/:id" element={<EditJob />} />
                            <Route path="/recruiter/profile" element={<RecruiterProfile />} />
                        </Route>
                    </Route>

                    {/* Recruiter Onboarding */}
                    <Route element={<RecruiterProtectedRoute onlyAuth={true} />}>
                        <Route path="/recruiter/complete-profile/:step?" element={<RecruiterInfoDetails />} />
                    </Route>

                    {/* Auth Selection */}
                    <Route path="/login" element={<SelectAccountPage />} />
                    <Route path="/signup" element={<SelectAccountPage />} />

                    {/* Candidate Auth Flow */}
                    <Route path="/candidate/login" element={<CandidateLogin />} />
                    <Route path="/candidate/signup" element={<CandidateSignup />} />
                    <Route path="/candidate/forgot-password" element={<CandidateForgotPassword />} />
                    <Route path="/candidate/verify-otp/:email" element={<CandidateOtpVerify />} />
                    <Route path="/candidate/reset-password" element={<CandidateResetPassword />} />

                    {/* Recruiter Auth Flow */}
                    <Route path="/recruiter/login" element={<RecruiterLogin />} />
                    <Route path="/recruiter/signup" element={<RecruiterSignup />} />
                    <Route path="/recruiter/forgot-password" element={<RecruiterForgotPassword />} />
                    <Route path="/recruiter/verify-otp/:email" element={<RecruiterOtpVerify />} />
                    <Route path="/recruiter/reset-password" element={<RecruiterResetPassword />} />

                    {/* Google Auth Callback and Flow */}
                    <Route path="/google-callback" element={<GoogleCallback />} />
                    <Route path="/auth/complete-profile" element={<CompleteProfile />} />

                    {/* Admin Routes (Protected & Lazy Loaded) */}
                    <Route element={<AdminProtectedRoute />}>
                        <Route path="/admin/dashboard" element={<AdminDashboard />} />
                        <Route path="/admin/recruiters" element={<RecruiterApproval />} />
                        <Route path="/admin/candidates" element={<CandidateManagement />} />
                        <Route path="/admin/jobs" element={<JobManagement />} />
                        <Route path="/admin/skills" element={<SkillManagement />} />
                        <Route path="/admin/departments" element={<DepartmentManagement />} />
                        <Route path="/admin/sub-admins" element={<SubAdminManagement />} />
                        <Route path="/admin/subscriptions" element={<SubscriptionManagement />} />
                    </Route>

                    {/* Admin Auth Routes (Secure) */}
                    <Route path="/auth/admin/secure/login" element={<AdminLogin />} />
                    <Route path="/auth/admin/secure/forgot-password" element={<AdminForgotPassword />} />
                    <Route path="/auth/admin/secure/verify-otp/:email" element={<AdminOtpVerify />} />
                    <Route path="/auth/admin/secure/reset-password" element={<AdminResetPassword />} />
                </Routes>
            </Suspense>        </BrowserRouter>
    )
}

export default App 
