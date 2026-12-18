const safeUrl=value=>{try{const u=new URL(value);return['http:','https:'].includes(u.protocol)?u.href:'https://example.com/'}catch{return'https://example.com/'}}
export class SpatialBrowser{
constructor(){this.windows=new Map()}
createWindow(options={}){const id=globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);const url=safeUrl(options.url||'https://example.com');const item={id,url,title:options.title||new URL(url).hostname,position:{x:0,y:1.4,z:-1.8},rotation:0,scale:1,curve:0,pinned:false,synced:false,history:[url],historyIndex:0};this.windows.set(id,item);return structuredClone(item)}
upsertWindow(source){if(!source?.id)return null;const item={...source,url:safeUrl(source.url),position:{x:0,y:1.4,z:-1.8,...source.position}};this.windows.set(item.id,item);return structuredClone(item)}
updateWindow(id,patch={}){const item=this.windows.get(id);if(!item)return null;const next={...item,...patch};if(patch.url)next.url=safeUrl(patch.url);if(patch.position)next.position={...item.position,...patch.position};next.scale=Math.max(.35,Math.min(2.5,Number(next.scale)||1));next.rotation=Number(next.rotation)||0;next.curve=Math.max(0,Math.min(1,Number(next.curve)||0));this.windows.set(id,next);return structuredClone(next)}
navigate(id,url){const item=this.windows.get(id);if(!item)return null;const target=safeUrl(url);item.history=[...item.history.slice(0,item.historyIndex+1),target];item.historyIndex=item.history.length-1;item.url=target;item.title=new URL(target).hostname;return structuredClone(item)}
back(id){const item=this.windows.get(id);if(!item||item.historyIndex<=0)return item?structuredClone(item):null;item.historyIndex--;item.url=item.history[item.historyIndex];item.title=new URL(item.url).hostname;return structuredClone(item)}
forward(id){const item=this.windows.get(id);if(!item||item.historyIndex>=item.history.length-1)return item?structuredClone(item):null;item.historyIndex++;item.url=item.history[item.historyIndex];item.title=new URL(item.url).hostname;return structuredClone(item)}
removeWindow(id){return this.windows.delete(id)}
list(){return[...this.windows.values()].map(v=>structuredClone(v))}
}