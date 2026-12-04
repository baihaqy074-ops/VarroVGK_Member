
import {NextRequest,NextResponse} from "next/server";
import {GetObjectCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {db,adminFrom,memberFrom} from "@/lib/server";
import {tigris,TIGRIS_BUCKET} from "@/lib/tigris";

export const runtime="nodejs";

export async function POST(req:NextRequest){
  const admin=await adminFrom(req);
  let user=admin.user;

  if(!user){
    const member=await memberFrom(req);

    if(!member.user){
      return NextResponse.json(
        {error:member.error},
        {status:member.status}
      );
    }

    user=member.user;
  }

  const {videoId}=await req.json();

  if(!videoId){
    return NextResponse.json(
      {error:"Video ID wajib diisi"},
      {status:400}
    );
  }

  const {data:v,error}=await db
    .from("videos")
    .select("storage_path")
    .eq("id",videoId)
    .single();

  if(error||!v){
    return NextResponse.json(
      {error:"Video tidak ditemukan"},
      {status:404}
    );
  }

  const command=new GetObjectCommand({
    Bucket:TIGRIS_BUCKET,
    Key:v.storage_path
  });

  const url=await getSignedUrl(
    tigris,
    command,
    {expiresIn:300}
  );

  return NextResponse.json({url});
}
