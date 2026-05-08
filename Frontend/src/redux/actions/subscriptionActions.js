import api from '../../utils/api'
import { setSubscription, setLoading, setError } from '../slices/subscriptionSlice'

export const fetchSubscriptionStatus = () => async (dispatch) => {
    dispatch(setLoading(true))
    try {
        const { data } = await api.get('/subscription/status')
        dispatch(setSubscription({ status: data.status, subscription: data.subscription }))
    } catch (err) {
        dispatch(setError(err?.response?.data?.message || 'Failed to fetch subscription'))
    } finally {
        dispatch(setLoading(false))
    }
}

export const requestSubscription = (plan) => async (dispatch) => {
    try {
        const { data } = await api.post('/subscription/request', { plan })
        dispatch(setSubscription({ status: 'PENDING', subscription: data.subscription }))
        return data
    } catch (err) {
        throw err
    }
}

export const verifySubscriptionOtp = (otp) => async (dispatch) => {
    try {
        const { data } = await api.post('/subscription/verify-otp', { otp })
        dispatch(setSubscription({ status: 'ACTIVE', subscription: data }))
        return data
    } catch (err) {
        throw err
    }
}
