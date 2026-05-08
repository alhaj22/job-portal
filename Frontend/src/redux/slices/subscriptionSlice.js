import { createSlice } from '@reduxjs/toolkit'

const subscriptionSlice = createSlice({
    name: 'subscription',
    initialState: {
        status: 'NONE', // NONE | PENDING | ACTIVE | EXPIRED
        subscription: null,
        loading: false,
        error: null,
    },
    reducers: {
        setSubscription: (state, action) => {
            state.status = action.payload.status
            state.subscription = action.payload.subscription ?? null
        },
        setLoading: (state, action) => { state.loading = action.payload },
        setError: (state, action) => { state.error = action.payload },
        clearSubscription: (state) => {
            state.status = 'NONE'
            state.subscription = null
        }
    }
})

export const { setSubscription, setLoading, setError, clearSubscription } = subscriptionSlice.actions
export default subscriptionSlice.reducer
