import {NextRequest,NextResponse} from "next/server";
import {PutObjectCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {adminFrom} from "@/lib/server";
import {tigris,TIGRIS_BUCKET} from "@/lib/tigris";

export const runtime="nodejs";

export async function POST(req:NextRequest){
  const a=await adminFrom(req);
  if(!a.user)return NextResponse.json({error:a.error},{status:a.status});

  const {albumId,title,fileName,contentType,fileSize}=await req.json();

  if(!albumId||!title||!fileName||!contentType||!fileSize)
    return NextResponse.json({error:"Data belum lengkap"},{status:400});

  if(!contentType.startsWith("video/"))
    return NextResponse.json({error:"File harus video"},{status:400});

  if(fileSize>200*1024*1024)
    return NextResponse.json({error:"Maksimum 200 MB"},{status:413});

  const safeName=String(fileName).replace(/[^a-zA-Z0-9._-]/g,"_");
  const path=`${albumId}/${crypto.randomUUID()}-${safeName}`;

  const command=new PutObjectCommand({
    Bucket:TIGRIS_BUCKET,
    Key:path,
    ContentType:contentType
  });

  const url=await getSignedUrl(tigris,command,{expiresIn:900});

  return NextResponse.json({url,path});
}
