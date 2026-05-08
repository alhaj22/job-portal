import { Router } from 'express'
import { protect, restrictTo } from '../../auth/middleware/auth.middleware'
import { listSubscriptionRequests, generateSubscriptionOtp, rejectSubscription } from '../controllers/adminSubscription.controller'

const router = Router()

router.use(protect, restrictTo('ADMIN'))

router.get('/list', listSubscriptionRequests)
router.post('/generate-otp', generateSubscriptionOtp)
router.post('/reject', rejectSubscription)

export default router
