import test from'node:test'
import assert from'node:assert/strict'
import{RoomStore}from'../src/rooms.js'
const socket=id=>({id})
test('creates unique room codes and assigns host',()=>{const s=new RoomStore();const a=s.create(socket('a'));const b=s.create(socket('b'));assert.match(a.room.code,/^[A-F0-9]{6}$/);assert.notEqual(a.room.code,b.room.code);assert.equal(a.player.role,'host')})
test('join and host migration preserve room state',()=>{const s=new RoomStore();const host=s.create(socket('host'));s.join(host.room.code,socket('guest'),'Guest');s.update(host.room.code,'host',{score:9},'golf');const result=s.leave('host');assert.equal(result.hostChanged,true);assert.equal(result.room.host,'guest');assert.equal(result.room.state.score,9);assert.equal(result.players[0].role,'host')})
test('removes empty rooms and rejects unknown joins',()=>{const s=new RoomStore();assert.equal(s.join('missing',socket('x')),null);const room=s.create(socket('one')).room;s.leave('one');assert.equal(s.rooms.has(room.code),false)})