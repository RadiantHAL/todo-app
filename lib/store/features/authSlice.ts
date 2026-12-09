import {createSlice,PayloadAction} from '@reduxjs/toolkit'
export interface AuthUser{
    id:number,
    username:string,
    email:string
}
interface AuthState {
    user:AuthUser | null
    isAuthenticated:boolean
    isLoading:boolean
}
const initialState : AuthState = {
    user:null,
    isAuthenticated:false,
    isLoading:false
}
export const authSlice = createSlice({
    name:"Auth",
    initialState,
    reducers:{
        setUser:(state, action:PayloadAction<AuthUser | null>)=>{
            state.user = action.payload
            state.isAuthenticated=Boolean(action.payload)
            state.isLoading = false
        },
        clearUser : (state)=>{
            state.user = null
            state.isAuthenticated=false
            state.isLoading = false
        },
        setLoading:(state, action:PayloadAction<boolean>)=>{
            state.isLoading = action.payload
        }
    }
})
export const {setUser,clearUser,setLoading} = authSlice.actions
export default authSlice.reducer
