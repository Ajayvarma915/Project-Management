import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import multer from 'multer'
import Apierror from '../utils/api-error.js'

export const publicDir=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../public')
const uploadDir=path.join(publicDir,'images')
fs.mkdirSync(uploadDir,{recursive:true})

//accepted types, and the extension each is saved with. HTML, SVG and scripts are not on the list.
const ALLOWED_TYPES={
    'image/png':'.png',
    'image/jpeg':'.jpg',
    'image/gif':'.gif',
    'image/webp':'.webp',
    'application/pdf':'.pdf',
    'text/plain':'.txt',
    'text/csv':'.csv',
    'application/zip':'.zip',
    'application/x-zip-compressed':'.zip',
    'application/msword':'.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'.docx',
    'application/vnd.ms-excel':'.xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'.xlsx',
    'application/vnd.ms-powerpoint':'.ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation':'.pptx'
}

const storage=multer.diskStorage({
    destination:function(req,file,cb){
        cb(null,uploadDir)
    },
    filename: function(req,file,cb){
        //a name nobody can guess, with the extension taken from the accepted type
        cb(null,`${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ALLOWED_TYPES[file.mimetype]}`)
    }
})

export const upload=multer({
    storage:storage,
    fileFilter:(req,file,cb)=>{
        if(!ALLOWED_TYPES[file.mimetype]){
            return cb(new Apierror(400,`Files of type ${file.mimetype} are not allowed`))
        }
        cb(null,true)
    },
    limits:{
        fileSize:1*1000*1000
    }
})
