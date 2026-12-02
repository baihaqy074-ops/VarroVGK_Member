import {NextRequest,NextResponse} from "next/server";
import {GetObjectCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {db,memberFrom} from "@/lib/server";
import {tigris,TIGRIS_BUCKET} from "@/lib/tigris";

export const runtime="nodejs";

export async function POST(req:NextRequest){
  const a=await memberFrom(req);
  if(!a.user)return NextResponse.json({error:a.error},{status:a.status});

  const now=new Date().toISOString();
  const {data:subs,error:se}=await db.from("subscriptions")
    .select("id")
    .eq("user_id",a.user.id)
    .lte("starts_at",now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .limit(1);

  if(se)return NextResponse.json({error:se.message},{status:500});
  if(!subs?.length)return NextResponse.json({error:"Langganan tidak aktif"},{status:403});

  const {videoId}=await req.json();
  if(!videoId)return NextResponse.json({error:"Video ID wajib diisi"},{status:400});

  const {data:v,error}=await db.from("videos")
    .select("storage_path")
    .eq("id",videoId)
    .single();

  if(error||!v)return NextResponse.json({error:"Video tidak ditemukan"},{status:404});

  const command=new GetObjectCommand({
    Bucket:TIGRIS_BUCKET,
    Key:v.storage_path
  });

  const url=await getSignedUrl(tigris,command,{expiresIn:300});
  return NextResponse.json({url});
}
