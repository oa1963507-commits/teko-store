const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../supabase/functions/teko-gallery/index.ts'),'utf8')
 .replace(/^import .*;$/m,'').replace('body:unknown','body').replace('get("SUPABASE_URL")!','get("SUPABASE_URL")');
function setup(){
 let handle;const files=new Map(),bucket={list:async()=>({data:[...files.keys()].map(name=>({name:name.split('/')[1]}))}),upload:async(path,blob)=>{files.set(path,blob);return {}}};
 const admin={auth:{getUser:async token=>({data:{user:token==='valid'?{id:'owner'}:{id:'visitor'}}})},storage:{from:name=>{assert.equal(name,'teko-gallery-settings');return bucket},getBucket:async()=>({data:{}})}};
 vm.runInNewContext(source,{Deno:{serve:fn=>handle=fn,env:{get:key=>key==='TEKO_OWNER_UID'?'owner':undefined}},createClient:()=>admin,Response,Blob});
 const call=(token,id)=>handle(new Request('https://example.com',{method:'POST',headers:token?{Authorization:'Bearer '+token}:{},body:JSON.stringify({id})}));
 const read=async()=>(await handle(new Request('https://example.com'))).json();
 return {files,call,read};
}
test('Only owner can remove; removal survives reads and repeating it is safe',async()=>{
 const {files,call,read}=setup();assert.equal((await call(null,'g1')).status,401);assert.equal((await call('other','g1')).status,403);
 assert.equal((await call('valid','../orders')).status,400);assert.equal(files.size,0);
 for(let i=0;i<2;i++)assert.equal((await call('valid','g1')).status,200);
 assert.deepEqual(await read(),{removed:['g1']});assert.equal(files.size,1);
});
