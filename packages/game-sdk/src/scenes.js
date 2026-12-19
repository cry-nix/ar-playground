function clearGroup(group){
  for(const child of [...group.children]){
    group.remove(child)
    child.traverse(object=>{
      object.geometry?.dispose?.()
      if(Array.isArray(object.material))object.material.forEach(material=>material.dispose?.())
      else object.material?.dispose?.()
    })
  }
}

function addMesh(group,THREE,geometry,color,position,rotation){
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.58,metalness:.12}))
  mesh.position.set(position[0],position[1],position[2])
  if(rotation)mesh.rotation.set(rotation[0],rotation[1],rotation[2])
  group.add(mesh)
  return mesh
}

function makeScene(build){
  return{
    mount({scene,THREE}){
      const group=new THREE.Group()
      scene.add(group)
      const update=(state,context={})=>{
        clearGroup(group)
        build(group,THREE,state||{},context||{})
      }
      update({}, {})
      return{
        update,
        dispose(){
          clearGroup(group)
          scene.remove(group)
        }
      }
    }
  }
}

export const golfScene=makeScene((group,THREE,state)=>{
  addMesh(group,THREE,new THREE.BoxGeometry(6,.12,3.2),0x286b4d,[0,-.12,-1.5])
  addMesh(group,THREE,new THREE.CylinderGeometry(.22,.22,.06,32),0x101b18,[0,-.035,-2.45])
  addMesh(group,THREE,new THREE.TorusGeometry(.22,.025,8,32),0xd7f4e7,[0,.02,-2.45],[Math.PI/2,0,0])
  addMesh(group,THREE,new THREE.SphereGeometry(.105,18,12),0xf6fff9,[-1.7,.11,.3])
  for(let i=0;i<3;i++)addMesh(group,THREE,new THREE.BoxGeometry(.4,.32,.35),0x987c55,[-.55+i*.65,.16,-1+i*.52])
  for(const hazard of state.hazards||[])addMesh(group,THREE,new THREE.CylinderGeometry(.2,.2,.18,20),0xee9562,[hazard.x||0,.09,hazard.z||-1])
  if(state.holePosition)addMesh(group,THREE,new THREE.TorusGeometry(.2,.025,8,24),0xe9f4e9,[state.holePosition.x||0,.04,state.holePosition.z||-2],[Math.PI/2,0,0])
  const shot=state.shots?.at(-1)
  if(shot){
    const distance=.4+shot.power/100*2.5
    const angle=THREE.MathUtils.degToRad(shot.aim)
    addMesh(group,THREE,new THREE.SphereGeometry(.1,16,12),shot.ghost?0x89a6ff:0xffffff,[Math.cos(angle)*distance,.1,-.2-Math.sin(angle)*distance])
  }
})

export const arenaScene=makeScene((group,THREE,state)=>{
  addMesh(group,THREE,new THREE.BoxGeometry(6,.12,6),0x242a40,[0,-.12,-1])
  const walls=[[0,.55,-4,6,1, .18],[0,.55,2,6,1,.18],[-3,.55,-1,.18,1,6],[3,.55,-1,.18,1,6]]
  for(const [x,y,z,w,h,d]of walls)addMesh(group,THREE,new THREE.BoxGeometry(w,h,d),0x4b5272,[x,y,z])
  for(const cover of state.cover||[])addMesh(group,THREE,new THREE.BoxGeometry(.8,.7,.55),0x7586b8,[cover.x||0,.35,cover.z||-1])
  addMesh(group,THREE,new THREE.CylinderGeometry(.32,.38,.9,20),0x65d8b9,[-1.55,.45,-1])
  addMesh(group,THREE,new THREE.CylinderGeometry(.32,.38,.9,20),0xf0789c,[1.55,.45,-1])
  addMesh(group,THREE,new THREE.TorusGeometry(.45,.035,8,32),0x6de8cc,[-1.55,.8,-1],[Math.PI/2,0,0])
  for(const projectile of state.projectiles||[])addMesh(group,THREE,new THREE.SphereGeometry(.09,12,8),projectile.kind==='hitscan'?0xffdb88:0xff8c73,[projectile.from==='you'?-0.7:.7,.9,-1.1])
})

export const partyScene=makeScene((group,THREE,state)=>{
  addMesh(group,THREE,new THREE.CylinderGeometry(2.8,2.8,.12,48),0x34305e,[0,-.12,-1])
  addMesh(group,THREE,new THREE.TorusGeometry(2.25,.035,8,48),0xc0a7ff,[0,.01,-1],[Math.PI/2,0,0])
  const colors=[0xf0a55d,0x67dcbf,0x8c9cff,0xf276a6]
  const modes=['hot-potato','reflex','coin-rush','dodge']
  modes.forEach((mode,index)=>{
    const angle=index*Math.PI/2
    const x=Math.cos(angle)*1.55,z=-1+Math.sin(angle)*1.55
    if(state.mode===mode)addMesh(group,THREE,new THREE.TorusGeometry(.48,.055,8,32),0xffffff,[x,.06,z],[Math.PI/2,0,0])
    addMesh(group,THREE,new THREE.BoxGeometry(.46,.46,.46),colors[index],[x,.32,z],[angle*.2,angle,angle*.1])
  })
  addMesh(group,THREE,new THREE.SphereGeometry(.22,20,16),0xf4cc69,[0,.35,-1])
  const count=Math.min(state.coins||0,12)
  for(let i=0;i<count;i++)addMesh(group,THREE,new THREE.CylinderGeometry(.1,.1,.035,16),0xf5d56b,[(i%4-1.5)*.5,.12,-.25-Math.floor(i/4)*.5],[Math.PI/2,0,0])
})

export const towerScene=makeScene((group,THREE,state)=>{
  addMesh(group,THREE,new THREE.BoxGeometry(4,.14,3),0x344251,[0,-.13,-1])
  const blocks=state.blocks||Array.from({length:9},(_,i)=>({id:String(i),x:i%3,y:Math.floor(i/3),z:0,removed:false}))
  for(const block of blocks){
    if(block.removed)continue
    const geometry=new THREE.BoxGeometry(.9,.27,.32)
    const x=((Number(block.x)||0)-1)*.95
    const y=.2+(Number(block.y)||0)*.29
    const z=(Number(block.z)||0)-1
    addMesh(group,THREE,geometry,block.owner?0xb68e66:0xc59c70,[x,y,z],[0,(Number(block.y)||0)%2?Math.PI/2:0,0])
  }
  addMesh(group,THREE,new THREE.TorusGeometry(.9,.035,8,36),state.unstable?0xff806e:0x6cdbb1,[0,.08,-1],[Math.PI/2,0,0])
})

export const territoryScene=makeScene((group,THREE,state,context={})=>{
  addMesh(group,THREE,new THREE.BoxGeometry(7,.1,5),0x1c3140,[0,-.11,-1])
  const zones=state.zones||{}
  const points=[['alpha',-2,-1],['beta',0,-2],['gamma',2,-1]]
  for(const [name,x,z]of points){
    const owner=zones[name]
    const color=owner?owner===(context.playerId||'you')?0x68e0bd:0xf276a6:0x879ba8
    addMesh(group,THREE,new THREE.CylinderGeometry(.65,.65,.035,32),owner?color:0x344958,[x,.02,z])
    addMesh(group,THREE,new THREE.TorusGeometry(.68,.045,8,32),color,[x,.08,z],[Math.PI/2,0,0])
    addMesh(group,THREE,new THREE.CylinderGeometry(.08,.08,.7,14),color,[x,.42,z])
  }
  addMesh(group,THREE,new THREE.ConeGeometry(.25,.7,18),0x6be0bd,[-2,.45,1],[Math.PI,0,0])
  addMesh(group,THREE,new THREE.ConeGeometry(.25,.7,18),0xf276a6,[2,.45,1],[Math.PI,0,0])
})
