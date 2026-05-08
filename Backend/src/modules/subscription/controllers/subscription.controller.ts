import { Request, Response } from 'express'
import prisma from '../../../config/db'

const PLAN_DAYS: Record<string, number> = {
    ONE_MONTH: 30,
    THREE_MONTHS: 90,
    SIX_MONTHS: 180,
    ONE_YEAR: 365,
}

export const requestSubscription = async (req: Request, res: Response) => {
    try {
        const { plan } = req.body
        const { id: userId, role } = (req as any).user

        if (!PLAN_DAYS[plan]) {
            return res.status(400).json({ message: 'Invalid plan selected' })
        }

        const existing = await prisma.subscription.findFirst({
            where: { userId, status: { in: ['PENDING', 'ACTIVE'] } }
        })
        if (existing) {
            return res.status(400).json({ message: 'You already have an active or pending subscription' })
        }

        const subscription = await prisma.subscription.create({
            data: { userId, userRole: role, plan, status: 'PENDING' }
        })

        res.status(201).json({ success: true, subscription })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}

export const verifySubscriptionOtp = async (req: Request, res: Response) => {
    try {
        const { otp } = req.body
        const { id: userId } = (req as any).user

        const subscription = await prisma.subscription.findFirst({
            where: { userId, status: 'PENDING' }
        })

        if (!subscription) {
            return res.status(404).json({ message: 'No pending subscription found' })
        }

        const otpRecord = await prisma.subscriptionOtp.findUnique({
            where: { subscriptionId: subscription.id }
        })

        if (!otpRecord) {
            return res.status(400).json({ message: 'OTP not generated yet. Please wait for admin.' })
        }

        if (otpRecord.used) {
            return res.status(400).json({ message: 'OTP already used' })
        }
        if (new Date() > otpRecord.expiresAt) {
            return res.status(400).json({ message: 'OTP has expired. Please contact admin for a new one.' })
        }
        if (otpRecord.code !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' })
        }

        const activatedAt = new Date()
        const expiresAt = new Date(Date.now() + PLAN_DAYS[subscription.plan] * 86400000)

        await prisma.$transaction([
            prisma.subscription.update({
                where: { id: subscription.id },
                data: { status: 'ACTIVE', activatedAt, expiresAt }
            }),
            prisma.subscriptionOtp.update({
                where: { id: otpRecord.id },
                data: { used: true }
            })
        ])

        // Notify admin rooms via WebSocket that subscription was activated
        if ((req as any).io) {
            (req as any).io.emit('subscriptionActivated', {
                userId,
                subscriptionId: subscription.id,
                plan: subscription.plan,
                expiresAt
            })
        }

        res.json({ success: true, message: 'Subscription activated successfully!', expiresAt })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}

export const getSubscriptionStatus = async (req: Request, res: Response) => {
    try {
        const { id: userId } = (req as any).user

        const subscription = await prisma.subscription.findFirst({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        })

        if (subscription?.status === 'ACTIVE' && subscription.expiresAt && subscription.expiresAt < new Date()) {
            await prisma.subscription.update({
                where: { id: subscription.id },
                data: { status: 'EXPIRED' }
            })
            return res.json({ status: 'EXPIRED', subscription: null })
        }

        res.json({ status: subscription?.status ?? 'NONE', subscription })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}
