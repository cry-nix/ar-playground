import test from'node:test'
import assert from'node:assert/strict'
import{Room}from'./room.js'
test('host migrates when owner leaves',()=>{const r=new Room('ABCD','one');r.add({id:'one',name:'One'});r.add({id:'two',name:'Two'});r.remove('one');assert.equal(r.hostId,'two')})
test('latest state is recoverable',()=>{const r=new Room('ABCD','one');r.setState({score:8},'golf');assert.deepEqual(r.snapshot().state,{score:8});assert.equal(r.snapshot().game,'golf')})