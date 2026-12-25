//SERVER_URL (or the address Render provides) is preferred: the Host header of a request can be forged, which matters for emailed links
export const publicBaseUrl=(req)=>(process.env.SERVER_URL || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/,"")
