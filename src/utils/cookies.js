//COOKIE_SAMESITE=none is only needed when the frontend is on a different site from the API
export const cookieOptions=()=>{
    const sameSite=process.env.COOKIE_SAMESITE || 'lax'
    return {
        httpOnly:true,
        secure:process.env.NODE_ENV==='production' || sameSite==='none',
        sameSite
    }
}
