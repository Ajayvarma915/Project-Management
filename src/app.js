import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser';
import { errorHandler } from './middlewares/error.middleware.js'
import { publicDir } from './middlewares/multer.middleware.js'

const app=express()

//behind a hosting provider's proxy, so req.protocol is https
if(process.env.NODE_ENV==='production') app.set('trust proxy',1)

//cors configurations. "*" cannot be combined with cookies, so it falls back to the local frontend
const corsOrigins=(process.env.CORS_ORIGIN || "").split(",").map((o)=>o.trim()).filter((o)=>o && o!=="*")
app.use(cors({
  origin:corsOrigins.length ? corsOrigins : "http://localhost:5173",
  credentials:true,
  methods:["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
  allowedHeaders:["Authorization","Content-Type"]
}))

//basic configurations
app.use(express.json({limit:"16kb"}))
app.use(express.urlencoded({extended:true,limit:'16kb'}))
//uploaded files are downloaded, never run as a page on this site
app.use(express.static(publicDir,{
  setHeaders:(res,filePath)=>{
    res.setHeader("X-Content-Type-Options","nosniff")
    if(!/\.(png|jpe?g|gif|webp)$/i.test(filePath)) res.setHeader("Content-Disposition","attachment")
  }
}))

//cookie Parser
app.use(cookieParser())
//Express 5 leaves req.body undefined when a request has no body
app.use((req,res,next)=>{ req.body??={}; next() })

//import the routes
import healthcheckRouter from './routes/healthcheck.routes.js'
import authRouter from './routes/auth.routes.js'
import projectRouter from './routes/project.routes.js'
import taskRouter from './routes/task.routes.js'
import noteRouter from './routes/note.routes.js'

app.use('/api/v1/healthcheck',healthcheckRouter)
app.use('/api/v1/auth',authRouter)
app.use('/api/v1/projects',projectRouter);
app.use('/api/v1/tasks',taskRouter);
app.use('/api/v1/notes/',noteRouter);

app.get('/', (req, res) => {
  res.send('Hello World!')
})

//must be registered after the routes
app.use(errorHandler)

export default app
