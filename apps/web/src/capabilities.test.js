import test from'node:test'
import assert from'node:assert/strict'
import{detectCapabilities}from'./capabilities.js'
test('simulated profiles are deterministic',()=>{assert.equal(detectCapabilities('AR-full').webxr,true);const v=detectCapabilities('Virtual-room');assert.equal(v.camera,false);assert.equal(v.orientation,false);assert.equal(v.pointer,true)})
test('automatic detection returns boolean flags',()=>{const c=detectCapabilities();for(const k of['webxr','orientation','camera','touch','pointer','secure'])assert.equal(typeof c[k],'boolean')})