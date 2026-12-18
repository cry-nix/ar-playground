import test from'node:test'
import assert from'node:assert/strict'
import{SpatialBrowser}from'./index.js'
test('windows can be transformed and pinned',()=>{const b=new SpatialBrowser(),w=b.createWindow({url:'https://example.org'}),n=b.updateWindow(w.id,{pinned:true,scale:1.4,position:{x:2}});assert.equal(n.pinned,true);assert.equal(n.position.x,2)})
test('unsafe URL schemes are rejected',()=>{const b=new SpatialBrowser(),w=b.createWindow({url:'javascript:alert(1)'});assert.equal(w.url,'https://example.com/')})