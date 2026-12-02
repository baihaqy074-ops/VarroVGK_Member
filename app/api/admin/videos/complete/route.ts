import {NextRequest,NextResponse} from "next/server";
import {db,adminFrom} from "@/lib/server";

export const runtime="nodejs";

export async function POST(req:NextRequest){
  const a=await adminFrom(req);
  if(!a.user)return NextResponse.json({error:a.error},{status:a.status});

  const {albumId,title,path}=await req.json();

  if(!albumId||!title||!path)
    return NextResponse.json({error:"Data belum lengkap"},{status:400});

  if(!String(path).startsWith(`${albumId}/`))
    return NextResponse.json({error:"Path tidak valid"},{status:400});

  const {data,error}=await db.from("videos")
    .insert({album_id:albumId,title,storage_path:path})
    .select()
    .single();

  if(error)return NextResponse.json({error:error.message},{status:400});

  return NextResponse.json({video:data});
}
