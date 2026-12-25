//SERVER_URL is preferred: the Host header of a request can be forged, which matters for emailed links
export const publicBaseUrl=(req)=>(process.env.SERVER_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/,"")
