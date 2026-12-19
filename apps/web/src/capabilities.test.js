import test from'node:test'
import assert from'node:assert/strict'
import{detectCapabilities}from'./capabilities.js'
test('virtual profile disables hardware capabilities but retains pointer',()=>{const c=detectCapabilities('Virtual-room',{});assert.equal(c.webxr,false);assert.equal(c.camera,false);assert.equal(c.touch,false);assert.equal(c.pointer,true)})
test('touch-only profile exposes touch and pointer fallback',()=>{const c=detectCapabilities('Touch-only',{});assert.equal(c.touch,true);assert.equal(c.orientation,false);assert.equal(c.webxr,false)})
test('automatic detection handles missing browser APIs',()=>{const c=detectCapabilities('auto',{});assert.equal(c.webxr,false);assert.equal(c.camera,false);assert.equal(c.pointer,false)})
test('automatic detection reports available secure WebXR',()=>{const env={window:{isSecureContext:true,DeviceOrientationEvent:function(){},PointerEvent:function(){}},navigator:{xr:{},mediaDevices:{getUserMedia(){}},maxTouchPoints:2}};const c=detectCapabilities('auto',env);assert.equal(c.webxr,true);assert.equal(c.orientation,true);assert.equal(c.camera,true);assert.equal(c.touch,true);assert.equal(c.pointer,true)})