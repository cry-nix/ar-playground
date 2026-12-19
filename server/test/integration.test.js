import test from'node:test'
import assert from'node:assert/strict'
import WebSocket from'ws'
import{once}from'node:events'
import{createRealtimeServer}from'../src/server.js'

function waitFor(socket,predicate,timeout=4000){
return new Promise((resolve,reject)=>{
const timer=setTimeout(()=>{socket.off('message',receive);reject(new Error('Timed out waiting for WebSocket message'))},timeout)
const receive=raw=>{
let message
try{message=JSON.parse(raw.toString())}catch{return}
if(!predicate(message))return
clearTimeout(timer)
socket.off('message',receive)
resolve(message)
}
socket.on('message',receive)
})
}

test('host, joiner, game action relay, state sync and host migration work end to end',async()=>{
const service=createRealtimeServer({host:'127.0.0.1',port:0})
await once(service.wss,'listening')
const address=service.wss.address()
const url='ws://127.0.0.1:'+address.port
const host=new WebSocket(url)
let client
try{
await once(host,'open')
const hostWelcome=waitFor(host,message=>message.type==='welcome')
host.send(JSON.stringify({type:'host',room:'PLAY42',name:'Host'}))
const first=await hostWelcome
assert.equal(first.code,'PLAY42')
assert.equal(first.role,'host')
client=new WebSocket(url)
await once(client,'open')
const clientWelcome=waitFor(client,message=>message.type==='welcome')
const hostPresence=waitFor(host,message=>message.type==='players'&&message.players.length===2)
client.send(JSON.stringify({type:'join',room:'PLAY42',name:'Guest'}))
const second=await clientWelcome
await hostPresence
assert.equal(second.role,'client')
assert.equal(second.players.length,2)
const anchorDenied=waitFor(client,message=>message.type==='error')
client.send(JSON.stringify({type:'anchor',origin:{x:2,y:0,z:1}}))
assert.match((await anchorDenied).message,/room host/)
const sharedAnchor=waitFor(client,message=>message.type==='anchor')
host.send(JSON.stringify({type:'anchor',origin:{x:0,y:0,z:-2}}))
assert.deepEqual((await sharedAnchor).origin,{x:0,y:0,z:-2})
const actionRelay=waitFor(host,message=>message.type==='action-proposal')
client.send(JSON.stringify({type:'action-proposal',room:'PLAY42',game:'golf',action:{type:'putt',power:65}}))
const action=await actionRelay
assert.equal(action.playerId,second.id)
assert.equal(action.action.type,'putt')
const stateSync=waitFor(client,message=>message.type==='state')
host.send(JSON.stringify({type:'state',room:'PLAY42',game:'golf',state:{strokes:1,score:4}}))
const snapshot=await stateSync
assert.deepEqual(snapshot.state,{strokes:1,score:4})
const migrated=waitFor(client,message=>message.type==='host')
host.close()
const migration=await migrated
assert.equal(migration.host,second.id)
assert.equal(migration.state.score,4)
}finally{
if(client&&client.readyState!==WebSocket.CLOSED)client.close()
if(host.readyState!==WebSocket.CLOSED)host.close()
await service.close()
}
})