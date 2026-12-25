import fs from 'fs'
import multer from 'multer'
import Apierror from '../utils/api-error.js'

//every error leaves the API as JSON, without stack traces
export const errorHandler=(err,req,res,next)=>{
    //files of a rejected request must not stay on the server
    Object.values(req.files || {}).flat().forEach((file)=>fs.rmSync(file.path,{force:true}))
    if(res.headersSent) return next(err)

    let status=500, message="Internal server error", errors=[]

    if(err instanceof Apierror){
        ({statusCode:status,message,errors}=err)
    } else if(err instanceof multer.MulterError){
        status=err.code==='LIMIT_FILE_SIZE' ? 413 : 400
        message=err.message
    } else if(err.name==='CastError' || err.name==='BSONError'){
        status=400
        message="Invalid id"
    } else if(err.name==='ValidationError'){
        status=400
        message=err.message
    } else if(err.code===11000){
        status=409
        message=`That ${Object.keys(err.keyValue || {})[0] || 'value'} is already in use`
    } else if(err.status>=400 && err.status<500){
        status=err.status
        message=err.message
    }

    if(status>=500) console.error(err)

    res.status(status).json({statusCode:status,data:null,message,success:false,errors})
}
