/* TEKO STORE — order persistence regression tests: never confirm an unregistered checkout. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const code=p=>fs.readFileSync(path.join(root,p),"utf8");
const editor=code("app.js");
const cart=code("cart.js");
const edge=code("supabase/functions/teko-order-link/index.ts");

test("One ZIP checkout is only confirmed when database registration succeeds",()=>{
 assert.ok(editor.includes("const ORDER_DB_REGISTRATION=ORDER_CLOUD.databaseOrdersEnabled===true||ORDER_DB_TEST"));
 assert.ok(editor.includes("if(ORDER_DB_REGISTRATION&&result.registered!==true)"));
 assert.ok(editor.includes("let result;"));
 assert.ok(editor.includes("result=await supabaseAction('finish',finishPayload)"));
 assert.equal(editor.split("result=await supabaseAction('finish',finishPayload)").length-1,2,"One normal finish and one retry");
 assert.ok(editor.includes("cloudRemainingMs()<14000"),"Retried writes must be bounded");
 assert.ok(edge.includes('if (insertError.code === "23505")'));
 assert.ok(edge.includes('eq("storage_path", path)'));
});
test("Single hoodie checkout failure saves ZIP, never claims DB registration or auto-opens WhatsApp",()=>{
 const start=editor.indexOf("if(ORDER_CLOUD.enabled===true&&!ORDER_DB_TEST&&!cloudCancelRequested&&cloudPreparedZip)");
 const end=editor.indexOf("}else{",start);
 assert.ok(start>0&&end>start);
 const fallback=editor.slice(start,end);
 assert.ok(fallback.includes("saveBlob(cloudPreparedZip"));
 assert.ok(fallback.includes("لسه ما اتأكدش"));
 assert.ok(fallback.includes("if(tab&&!tab.closed)tab.close()"));
 assert.ok(!fallback.includes("recordOrder(code)"));
 assert.ok(!fallback.includes("tab.location.replace("));
 assert.ok(!fallback.includes("window.location.href="));
});
test("Cart order checkout failure retains cart and ZIP without falsely confirming an order",()=>{
 const start=cart.indexOf('if(!cloudCancelRequested&&zip){',cart.indexOf("async function submit()"));
 const end=cart.indexOf('}finally{',start);
 assert.ok(start>0&&end>start);
 const fallback=cart.slice(start,end);
 assert.ok(fallback.includes('saveBlob(zip,"TEKO-ORDER-"'));
 assert.ok(fallback.includes("لسه ما اتأكدش"));
 assert.ok(fallback.includes("if(tab&&!tab.closed)tab.close()"));
 assert.ok(!fallback.includes("tab.location.replace("));
 assert.ok(!fallback.includes("window.location.href="));
 assert.ok(cart.includes("السلة كما هي")||cart.includes("السلة محفوظة"));
});
test("No customer or private credentials are placed in public checkout JS",()=>{
 assert.ok(!editor.includes("SUPABASE_SERVICE_ROLE_KEY"));
 assert.ok(!cart.includes("SUPABASE_SERVICE_ROLE_KEY"));
 assert.ok(!editor.includes("TEKO_OWNER_UID"));
 assert.ok(!cart.includes("TEKO_OWNER_UID"));
});

test("A lost finish reply resumes the same uploaded order after reload",async()=>{
 const vm=require("node:vm");
 const {webcrypto}=require("node:crypto");
 const calls=[];
 const saved=new Map();
 const order={code:"TK-12345678",created:"first",customer:{name:"Test"}};
 const path="orders/12345678-1234-1234-1234-123456789012.zip";
 const origin="https://test.example";
 const signed=kind=>origin+"/storage/v1/object/"+kind+"teko-orders/"+path+"?token=test";
 let lostReply=true;
 const context={
  TextEncoder,Uint8Array,crypto:webcrypto,URL,Date,
  sessionStorage:{getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)},
  ORDER_CLOUD:{supabaseOrigin:origin},ORDER_DB_REGISTRATION:true,ORDER_DB_TEST:false,
  cloudCancelRequested:false,cloudRemainingMs:()=>20000,turnstileToken:"test",
  assertCloudNotCancelled(){},requireCloudTime(){},cloudMessage(){},window:{},
  uploadZipWithProgress:async()=>calls.push(["upload"]),
  supabaseAction:async(action,payload)=>{
   calls.push([action,payload]);
   if(action==="init")return {uploadUrl:signed("upload/sign/"),path,size:100,proof:"test",expires:Date.now()+60000};
   if(lostReply)throw Error("Reply lost");
   return {registered:true,downloadUrl:signed("sign/")};
  }
 };
 const helpers=editor.slice(editor.indexOf("async function cloudCheckoutAttempt"),editor.indexOf("async function uploadZipForOrder"));
 vm.createContext(context);
 vm.runInContext("let cloudPreparedZip;"+helpers,context);
 const first=await context.cloudCheckoutAttempt(order,[]);
 await assert.rejects(context.uploadZipForSupabase(order.code,{size:100},order,first),/Reply lost/);
 const secondOrder={...order,code:"TK-87654321",created:"later"};
 const second=await context.cloudCheckoutAttempt(secondOrder,[]);
 assert.equal(second.previous.code,order.code);
 secondOrder.code=second.previous.code;
 lostReply=false;
 await context.uploadZipForSupabase(secondOrder.code,null,secondOrder,second);
 assert.deepEqual(calls.map(([action])=>action),["init","upload","finish","finish","finish"]);
 for(const [action,payload] of calls)if(action==="finish"){
  assert.equal(payload.path,path);
  assert.equal(payload.order.code,order.code);
 }
});
