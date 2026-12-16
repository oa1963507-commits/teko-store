import {createClient} from "npm:@supabase/supabase-js@2";
const allowed=new Set(["https://teko-store.pages.dev","https://oa1963507-commits.github.io"]);
const prefix="gallery-removed-v1";
Deno.serve(async req=>{
 const origin=req.headers.get("Origin")||"";
 const headers={"Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Origin":allowed.has(origin)?origin:"null","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"apikey, authorization, content-type"};
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
 if(origin&&!allowed.has(origin))return reply({error:"Forbidden origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 try{
  const key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const bucketName="teko-gallery-settings";
  const bucket=admin.storage.from(bucketName);
  if(req.method==="GET"){
   const ids=[];
   for(let offset=0;;offset+=100){
    const {data,error}=await bucket.list(prefix,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
    if(error){
     if(String(error.message).toLowerCase().includes("bucket not found"))return reply({removed:[]});
     throw error;
    }
    for(const f of data)if(/^[a-zA-Z0-9_-]{1,100}\.json$/.test(f.name))ids.push(f.name.slice(0,-5));
    if(data.length<100)break;
   }
   return reply({removed:ids});
  }
  if(req.method!=="POST")return reply({error:"Method not allowed"},405);
  const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if(!token)return reply({error:"Sign in required"},401);
  const {data,error}=await admin.auth.getUser(token);
  if(error||!data.user)return reply({error:"Session expired"},401);
  const owner=Deno.env.get("TEKO_OWNER_UID");
  const storeAdmin=data.user.app_metadata?.teko_store_role==="admin" && !!data.user.email_confirmed_at;
  if(!owner || (data.user.id!==owner && !storeAdmin))return reply({error:"Owner only"},403);
  const {id}=await req.json();
  if(typeof id!=="string"||!/^[a-zA-Z0-9_-]{1,100}$/.test(id))return reply({error:"Invalid ID"},400);
  const {data:existing}=await admin.storage.getBucket(bucketName);
  if(!existing){
   const created=await admin.storage.createBucket(bucketName,{public:false,allowedMimeTypes:["application/json"],fileSizeLimit:1024});
   if(created.error&&!(await admin.storage.getBucket(bucketName)).data)throw created.error;
  }
  const result=await bucket.upload(prefix+"/"+id+".json",new Blob(["{}"],{type:"application/json"}),{upsert:true,contentType:"application/json"});
  if(result.error)throw result.error;
  return reply({removed:id});
 }catch{return reply({error:"تعذر تحديث بيانات المعرض"},500);}
});
