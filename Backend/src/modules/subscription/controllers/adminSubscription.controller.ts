import { Request, Response } from 'express'
import prisma from '../../../config/db'
import { generateOtp } from '../../../utils/mailer'

export const listSubscriptionRequests = async (_req: Request, res: Response) => {
    try {
        const requests = await prisma.subscription.findMany({
            where: { status: { in: ['PENDING', 'ACTIVE', 'EXPIRED'] } },
            orderBy: { requestedAt: 'desc' },
            include: { otp: true }
        })

        const enriched = await Promise.all(requests.map(async (sub) => {
            let userInfo: any = null
            if (sub.userRole === 'CANDIDATE') {
                userInfo = await prisma.candidate.findUnique({
                    where: { id: sub.userId },
                    select: { fullName: true, email: true, mobile: true }
                })
            } else if (sub.userRole === 'RECRUITER') {
                userInfo = await prisma.recruiter.findUnique({
                    where: { id: sub.userId },
                    select: { fullName: true, email: true, mobile: true, companyName: true }
                })
            }
            return { ...sub, userInfo }
        }))

        res.json({ requests: enriched })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}

export const generateSubscriptionOtp = async (req: Request, res: Response) => {
    try {
        const { subscriptionId } = req.body

        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId }
        })
        if (!subscription || subscription.status !== 'PENDING') {
            return res.status(400).json({ message: 'Invalid or already processed subscription' })
        }

        // Delete old OTP if exists
        await prisma.subscriptionOtp.deleteMany({ where: { subscriptionId } })

        const code = generateOtp()
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000) // 30 min

        await prisma.subscriptionOtp.create({
            data: { subscriptionId, code, expiresAt }
        })

        // Notify user via WebSocket that OTP is ready
        if ((req as any).io) {
            (req as any).io.to(subscription.userId).emit('subscriptionOtpReady', {
                message: 'Admin has generated your activation OTP. Please enter it to activate your subscription.'
            })
        }

        res.json({ success: true, otp: code, expiresAt })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}

export const rejectSubscription = async (req: Request, res: Response) => {
    try {
        const { subscriptionId } = req.body

        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId }
        })

        await prisma.subscription.update({
            where: { id: subscriptionId },
            data: { status: 'REJECTED' }
        })

        // Notify user via WebSocket
        if ((req as any).io && subscription) {
            (req as any).io.to(subscription.userId).emit('subscriptionRejected', {
                message: 'Your subscription request was rejected. Please contact admin.'
            })
        }

        res.json({ success: true, message: 'Subscription rejected' })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Server error' })
    }
}
