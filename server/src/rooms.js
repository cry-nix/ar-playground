import{randomBytes}from'node:crypto'
export class RoomStore{constructor(){this.rooms=new Map()}
create(socket,name='Host'){let code;do{code=randomBytes(3).toString('hex').slice(0,6).toUpperCase()}while(this.rooms.has(code));const room={code,host:socket.id,players:new Map(),state:{},game:null,updatedAt:Date.now()};this.rooms.set(code,room);return this.add(room,socket,name,'host')}
join(code,socket,name='Player'){const room=this.rooms.get(String(code||'').toUpperCase());if(!room)return null;return this.add(room,socket,name,'client')}
add(room,socket,name,role){const player={id:socket.id,name:String(name).slice(0,24),role,joinedAt:Date.now()};room.players.set(socket.id,{socket,player});return{room,player}}
leave(socketId){for(const[code,room]of this.rooms){if(!room.players.has(socketId))continue;room.players.delete(socketId);let hostChanged=false;if(room.host===socketId){const next=room.players.values().next().value;room.host=next?.player.id||null;if(next){next.player.role='host';hostChanged=true}}if(!room.players.size)this.rooms.delete(code);return{room,hostChanged,players:[...room.players.values()].map(v=>v.player)}}return null}
update(code,socketId,state,game){const room=this.rooms.get(code);if(!room||!room.players.has(socketId))return false;room.state=state;room.game=game||room.game;room.updatedAt=Date.now();return true}
snapshot(room){return{code:room.code,host:room.host,players:[...room.players.values()].map(v=>v.player),state:room.state,game:room.game,updatedAt:room.updatedAt}}
}