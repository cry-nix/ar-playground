import{createRealtimeServer}from'./server.js'

const port=Number(process.env.PORT||8787)
const host=process.env.HOST||'0.0.0.0'
const allowedOrigins=(process.env.ALLOWED_ORIGINS||'').split(',').map(value=>value.trim()).filter(Boolean)
const service=createRealtimeServer({host,port,allowedOrigins})
service.wss.on('listening',()=>console.log('AR Playground signaling server listening on '+port))
