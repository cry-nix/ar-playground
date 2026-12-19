import test from'node:test'
import assert from'node:assert/strict'
import{GameSDK,gameRegistry,registerGame}from'./index.js'
test('all catalog games initialize',()=>{const sdk=new GameSDK();for(const id of['golf','arena','party','tower','territory'])assert.equal(sdk.start(id).phase,'playing')})
test('golf reducer records strokes and shot parameters',()=>{const sdk=new GameSDK(),next=sdk.dispatch('golf',sdk.start('golf'),{type:'putt',aim:45,power:70});assert.equal(next.strokes,1);assert.equal(next.shots[0].aim,45);assert.equal(next.shots[0].power,70)})
test('tower collapse ends round',()=>{const sdk=new GameSDK(),next=sdk.dispatch('tower',sdk.start('tower'),{type:'collapse',winner:'p1'});assert.equal(next.phase,'finished');assert.equal(next.winner,'p1')})
test('party modes reject unknown modes',()=>{const sdk=new GameSDK(),next=sdk.dispatch('party',sdk.start('party'),{type:'mode',mode:'invalid'});assert.equal(next.mode,'hot-potato');assert.ok(gameRegistry.size>=5)})
test('plugin manifests expose catalog metadata and a scene module',()=>{const sdk=new GameSDK();const scene={mount:()=>()=>{}};const reducer=(state,action)=>({...state,...action});const initialState=()=>({ready:true});const manifest={id:'plugin-test',name:'Plugin Test',category:'TEST',description:'Registry extension'};registerGame(manifest,reducer,initialState,scene);assert.equal(sdk.scene('plugin-test'),scene);assert.equal(sdk.list().find(item=>item.id==='plugin-test').category,'TEST');assert.deepEqual(sdk.start('plugin-test'),{ready:true});});
