import { golfScene, arenaScene, partyScene, towerScene, territoryScene } from './scenes.js'
const clone=value=>structuredClone(value)
export const gameRegistry=new Map()
export function registerGame(manifest,reducer,initialState,scene=manifest?.scene||null){if(!manifest?.id||typeof reducer!=='function'||typeof initialState!=='function')throw new Error('Game requires manifest, reducer, and state factory');if(gameRegistry.has(manifest.id))throw new Error('Game already registered: '+manifest.id);gameRegistry.set(manifest.id,{manifest,reducer,initialState,scene})}
export class GameSDK{start(id,context={}){const game=gameRegistry.get(id);if(!game)throw new Error('Unknown game: '+id);return game.initialState(context)}dispatch(id,state,action){const game=gameRegistry.get(id);if(!game)throw new Error('Unknown game: '+id);return game.reducer(clone(state||{}),action)}scene(id){return gameRegistry.get(id)?.scene||null}list(){return[...gameRegistry.values()].map(game=>game.manifest)}}
const base=context=>({phase:'playing',players:(context.players||[{id:'you',name:'You'}]).map(player=>({...player,score:0,health:100,shield:50})),turn:0,events:[]})
const event=(state,action)=>({...state,events:[...(state.events||[]).slice(-19),{type:action.type,playerId:action.playerId||null,at:action.at??null}]})
registerGame({id:'golf',name:'Mini Golf',category:'SPORT',description:'Design a course, read the angles, sink the putt.',players:'1–4',icon:'⛳',tone:'mint',features:['hole placement','aim/power','bank shots','moving hazards','turn-based','ghost balls','stroke scoreboard']},(state,action)=>{
if(action.type==='putt'||action.type==='ghost-shot'){const shot={id:action.id||String((state.shots||[]).length+1),playerId:action.playerId||'you',aim:Number(action.aim)||0,power:Math.max(0,Math.min(100,Number(action.power)||0)),bank:action.bank||false,ghost:action.type==='ghost-shot'};return event({...state,strokes:state.strokes+1,shots:[...state.shots,shot],ghostBalls:shot.ghost?[...state.ghostBalls,shot]:state.ghostBalls,turn:state.mode==='turn-based'?(state.turn+1)%Math.max(state.players.length,1):state.turn},action)}
if(action.type==='place-hole')return event({...state,holePosition:{x:Number(action.x)||0,z:Number(action.z)||-2},holePlaced:true},action)
if(action.type==='move-hazard')return event({...state,hazards:state.hazards.map(h=>h.id===action.id?{...h,x:Number(action.x)||0,z:Number(action.z)||0}:h)},action)
if(action.type==='add-hazard')return event({...state,hazards:[...state.hazards,{id:action.id||String(state.hazards.length+1),x:Number(action.x)||0,z:Number(action.z)||0,moving:true}]},action)
if(action.type==='mode')return{...state,mode:action.mode==='simultaneous'?'simultaneous':'turn-based'}
if(action.type==='hole')return{...state,hole:state.hole+1,strokes:0,shots:[],holePlaced:false}
if(action.type==='score')return{...state,players:state.players.map(p=>p.id===(action.playerId||'you')?{...p,score:p.score+1}:p)}
return state
},context=>({...base(context),hole:1,strokes:0,shots:[],ghostBalls:[],hazards:[{id:'hazard-1',x:.7,z:-1,moving:true}],holePosition:{x:0,z:-2},holePlaced:false,mode:'turn-based'}),golfScene)
registerGame({id:'arena',name:'Arena Shooter',category:'VERSUS',description:'A tactical arena with cover, shields and rounds.',players:'2',icon:'⬡',tone:'pink',features:['cover placement','health','shields','dash','reload','projectile sync','round timer']},(state,action)=>{
if(action.type==='hit')return event({...state,players:state.players.map(p=>p.id===action.targetId?{...p,health:Math.max(0,p.health-Math.max(0,Math.min(100,action.damage||10)))}:p)},action)
if(action.type==='shield')return{...state,players:state.players.map(p=>p.id===(action.playerId||'you')?{...p,shield:Math.min(100,p.shield+25)}:p)}
if(action.type==='place-cover')return event({...state,cover:[...state.cover,{id:action.id||String(state.cover.length+1),x:Number(action.x)||0,z:Number(action.z)||-1}]},action)
if(action.type==='projectile')return event({...state,projectiles:[...state.projectiles,{id:action.id||String(state.projectiles.length+1),from:action.playerId||'you',target:action.targetId||null,kind:action.kind==='hitscan'?'hitscan':'projectile',at:action.at??null}]},action)
if(action.type==='reload')return{...state,ammo:12}
if(action.type==='rematch')return{...state,phase:'playing',players:state.players.map(player=>({...player,health:100,shield:50})),ammo:12,cover:[],projectiles:[],timer:180,round:(state.round||1)+1}
if(action.type==='action')return event({...state,actions:state.actions+1},action)
if(action.type==='dash')return event({...state,dashes:state.dashes+1},action)
if(action.type==='tick')return{...state,timer:Math.max(0,state.timer-1),phase:state.timer<=1?'finished':state.phase}
return state
},context=>({...base(context),ammo:12,cover:[],projectiles:[],timer:180,dashes:0,round:1}),arenaScene)
export const partyModes=['hot-potato','reflex','coin-rush','dodge']
registerGame({id:'party',name:'Party Arcade',category:'PARTY',description:'Hot Potato, Reflex Duel, Coin Rush and Dodge.',players:'2–8',icon:'✳',tone:'purple',modes:partyModes,features:['Hot Potato Timer Pass','Target Reflex Duel','Coin Rush Collector','Dodge Wave Survival']},(state,action)=>{
if(action.type==='mode')return{...state,mode:partyModes.includes(action.mode)?action.mode:state.mode,scores:{},timer:20,coins:0,wave:1,holder:state.players[0]?.id||'you'}
if(action.type==='score')return{...state,scores:{...state.scores,[action.playerId]:((state.scores||{})[action.playerId]||0)+(action.points||1)}}
if(action.type==='pass')return event({...state,holder:action.to||null,passes:state.passes+1},action)
if(action.type==='reflex-hit')return{...state,reflexWinner:action.playerId||'you',scores:{...state.scores,[action.playerId||'you']:((state.scores||{})[action.playerId||'you']||0)+1}}
if(action.type==='coin')return{...state,coins:state.coins+1,scores:{...state.scores,[action.playerId||'you']:((state.scores||{})[action.playerId||'you']||0)+1}}
if(action.type==='timer-tick')return{...state,timer:Math.max(0,state.timer-1),phase:state.timer<=1?'finished':state.phase}
if(action.type==='wave')return{...state,wave:state.wave+1}
if(action.type==='survive')return{...state,survival:(state.survival||0)+1}
return state
},context=>({...base(context),mode:'hot-potato',scores:{},timer:20,coins:0,passes:0,holder:context.players?.[0]?.id||'you',wave:1,survival:0}),partyScene)
registerGame({id:'tower',name:'Tabletop Tower',category:'PHYSICS',description:'Pull a block. Keep the stack standing.',players:'2–6',icon:'▤',tone:'orange',features:['block placement','block pull','stability estimate','collapse detection']},(state,action)=>{
if(action.type==='place')return event({...state,blocks:[...state.blocks,{id:action.id||String(state.blocks.length),x:Number(action.x)||0,y:Number(action.y??state.blocks.length),z:Number(action.z)||0,removed:false,owner:action.playerId||'you'}]},action)
if(action.type==='pull'){const blocks=state.blocks.map(block=>block.id===action.id?{...block,removed:true}:block);const active=blocks.filter(block=>!block.removed);const unstable=active.length<3||Math.abs(active.reduce((sum,b)=>sum+b.x,0)/Math.max(active.length,1))>1.1;return event({...state,blocks,unstable},action)}
if(action.type==='collapse')return{...state,phase:'finished',winner:action.winner||null,unstable:true}
if(action.type==='reset')return{...state,blocks:[],unstable:false,phase:'playing'}
return state
},context=>({...base(context),blocks:Array.from({length:9},(_,i)=>({id:String(i),x:(i%3)-1,y:Math.floor(i/3),z:0,removed:false})),unstable:false}),towerScene)
registerGame({id:'territory',name:'Territory Capture',category:'TACTICAL',description:'Control zones and track the shifting front line.',players:'2–6',icon:'⌖',tone:'blue',features:['zone control','radar state','tagger and runner']},(state,action)=>{
if(action.type==='capture')return event({...state,zones:{...state.zones,[action.zone]:action.playerId},scores:{...state.scores,[action.playerId]:((state.scores||{})[action.playerId]||0)+1}},action)
if(action.type==='tag')return event({...state,tagger:action.playerId,tagged:action.targetId},action)
if(action.type==='round')return{...state,round:state.round+1,tagger:state.tagged||state.tagger,tagged:null}
return state
},context=>({...base(context),zones:{alpha:null,beta:null,gamma:null},scores:{},tagger:context.players?.[0]?.id||'you',tagged:null,round:1}),territoryScene)
