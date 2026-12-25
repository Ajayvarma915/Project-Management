import 'dotenv/config'   // must stay first: app.js reads CORS_ORIGIN as soon as it is imported
import app from './app.js'
import connectDB from './db/index.js'

const port=process.env.PORT || 3000;


connectDB()
.then(()=>{
  app.listen(port, () => {
    console.log(`Example app listening on port http://localhost:${port}`)
  })
})
.catch((err)=>{
  console.log("MongoDB Connection error",err);
  process.exit(1)
})
