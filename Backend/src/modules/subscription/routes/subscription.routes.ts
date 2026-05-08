import { Router } from 'express'
import { protect } from '../../auth/middleware/auth.middleware'
import { requestSubscription, verifySubscriptionOtp, getSubscriptionStatus } from '../controllers/subscription.controller'

const router = Router()

router.use(protect)

router.post('/request', requestSubscription)
router.post('/verify-otp', verifySubscriptionOtp)
router.get('/status', getSubscriptionStatus)

export default router
