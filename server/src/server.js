import{WebSocketServer,WebSocket}from'ws'
import{RoomStore}from'./rooms.js'

export function createRealtimeServer({host='0.0.0.0',port=8787,allowedOrigins=[]}={}){
const store=new RoomStore()
const originSet=new Set(allowedOrigins)
const wss=new WebSocketServer({host,port,maxPayload:256*1024,verifyClient:(info,done)=>done(originSet.size===0||originSet.has(info.origin||''),403,'Origin not allowed')})
let nextId=1
const send=(socket,payload)=>{if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(payload))}
const broadcast=(room,payload,except)=>{for(const[id,entry]of room.players)if(id!==except)send(entry.socket,payload)}
const names=room=>[...room.players.values()].map(value=>value.player)

wss.on('connection',socket=>{
socket.id='p'+nextId++
socket.alive=true
socket.on('pong',()=>socket.alive=true)
socket.on('message',raw=>{
const now=Date.now()
socket.messageTimes=(socket.messageTimes||[]).filter(time=>now-time<5000)
if(socket.messageTimes.length>=120)return send(socket,{type:'error',message:'Rate limit exceeded'})
socket.messageTimes.push(now)
let message
try{message=JSON.parse(raw.toString())}catch{return send(socket,{type:'error',message:'Invalid JSON'})}
if(message.type==='ping')return send(socket,{type:'pong',sentAt:message.sentAt})
if(message.type==='host'){
const result=store.create(socket,message.name,message.room)
socket.room=result.room.code
send(socket,{type:'welcome',id:socket.id,role:'host',...store.snapshot(result.room)})
broadcast(result.room,{type:'players',players:names(result.room)},socket.id)
return
}
if(message.type==='join'||message.type==='reconnect'){
const result=message.type==='join'?store.join(message.room,socket,message.name):store.reconnect(message.room,socket,message.name)
if(!result)return send(socket,{type:'error',message:message.type==='join'?'Room not found or room is full':'Room is full or reconnect code is invalid'})
socket.room=result.room.code
send(socket,{type:'welcome',id:socket.id,role:result.player.role,...store.snapshot(result.room)})
broadcast(result.room,{type:'players',players:names(result.room)},socket.id)
return
}
if(message.type==='proposal'){
const room=store.rooms.get(String(message.room||socket.room||'').toUpperCase())
if(!room||!room.players.has(socket.id))return send(socket,{type:'error',message:'Not a room member'})
const hostEntry=room.players.get(room.host)
if(hostEntry)send(hostEntry.socket,{type:'proposal',state:message.state,game:message.game,playerId:socket.id})
return
}
if(message.type==='action-proposal'){
const room=store.rooms.get(socket.room)
if(!room||!room.players.has(socket.id)||room.host===socket.id)return
if(!message.action||typeof message.action.type!=='string'||JSON.stringify(message.action).length>4000)return send(socket,{type:'error',message:'Invalid game action'})
const hostEntry=room.players.get(room.host)
if(hostEntry)send(hostEntry.socket,{type:'action-proposal',game:String(message.game||room.game||''),action:message.action,playerId:socket.id})
return
}
if(message.type==='rtc-signal'){
const room=store.rooms.get(socket.room)
const target=room?.players.get(String(message.target||''))
if(target)send(target.socket,{type:'rtc-signal',from:socket.id,signal:message.signal})
return
}
if(message.type==='anchor'){
const room=store.rooms.get(socket.room)
if(!room||!room.players.has(socket.id))return
const origin=message.origin||{}
if(!['x','y','z'].every(key=>Number.isFinite(Number(origin[key]))))return send(socket,{type:'error',message:'Invalid anchor origin'})
room.anchor={x:Number(origin.x),y:Number(origin.y),z:Number(origin.z)}
room.updatedAt=Date.now()
broadcast(room,{type:'anchor',origin:room.anchor},socket.id)
return
}
if(message.type==='spatial-window'){
const room=store.rooms.get(socket.room)
if(!room||!room.players.has(socket.id)||!message.object||JSON.stringify(message.object).length>20000)return
if(!store.upsertObject(room.code,socket.id,message.object))return
broadcast(room,{type:'spatial-window',from:socket.id,object:message.object},socket.id)
return
}
if(message.type==='state'){
const room=store.rooms.get(String(message.room||socket.room||'').toUpperCase())
if(!room||room.host!==socket.id)return send(socket,{type:'error',message:'Only the room host can publish authoritative state'})
if(!message.state||typeof message.state!=='object')return send(socket,{type:'error',message:'State must be an object'})
if(JSON.stringify(message.state).length>100000)return send(socket,{type:'error',message:'Game state exceeds 100 KB'})
store.update(room.code,socket.id,message.state,String(message.game||''))
broadcast(room,{type:'state',state:room.state,game:room.game,updatedAt:room.updatedAt},socket.id)
return
}
if(message.type==='action'){
const room=store.rooms.get(socket.room)
if(room)broadcast(room,{type:'action',playerId:socket.id,action:message.action},socket.id)
}
})
socket.on('close',()=>{
const result=store.leave(socket.id)
if(result){
broadcast(result.room,{type:'players',players:result.players})
if(result.hostChanged)broadcast(result.room,{type:'host',host:result.room.host,state:result.room.state})
}
})
})

const heartbeat=setInterval(()=>{
for(const socket of wss.clients){
if(!socket.alive){socket.terminate();continue}
socket.alive=false
socket.ping()
}
},25000)
heartbeat.unref?.()
wss.on('close',()=>clearInterval(heartbeat))
return{wss,store,close:()=>new Promise(resolve=>{clearInterval(heartbeat);for(const socket of wss.clients)socket.close();wss.close(resolve)})}
}
