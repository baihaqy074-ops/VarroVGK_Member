
"use client";

import {useEffect,useState} from "react";
import {useParams,useRouter} from "next/navigation";
import {supabase} from "@/lib/supabase";

export default function Album(){
  const {id}=useParams<{id:string}>();
  const router=useRouter();

  const [videos,V]=useState<any[]>([]);
  const [current,C]=useState<any>(null);
  const [url,U]=useState("");
  const [title,T]=useState("");
  const [msg,M]=useState("");

  useEffect(()=>{
    (async()=>{
      const {data:{session}}=await supabase.auth.getSession();

      if(!session){
        router.push("/");
        return;
      }

      const {data:p}=await supabase
        .from("profiles")
        .select("role")
        .eq("id",session.user.id)
        .single();

      const isAdmin=String(p?.role||"").trim().toLowerCase()==="admin";

      if(!isAdmin){
        const {data:s}=await supabase
          .from("subscriptions")
          .select("id")
          .eq("user_id",session.user.id)
          .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
          .limit(1);

        if(!s?.length){
          router.push("/subscribe");
          return;
        }
      }

      const {data:a,error:ae}=await supabase
        .from("albums")
        .select("title")
        .eq("id",id)
        .single();

      if(ae){
        M(ae.message);
        return;
      }

      T(a?.title||"Album");

      const {data:v,error:ve}=await supabase
        .from("videos")
        .select("*")
        .eq("album_id",id)
        .order("created_at");

      if(ve){
        M(ve.message);
        return;
      }

      V(v||[]);

      if(v?.[0]){
        pick(v[0],session.access_token);
      }
    })();
  },[id]);

  async function pick(v:any,t?:string){
    const {data:{session}}=await supabase.auth.getSession();
    const token=t||session?.access_token;

    if(!token)return;

    C(v);
    U("");
    M("Memuat video...");

    const r=await fetch("/api/videos/signed-url",{
      method:"POST",
      headers:{
        Authorization:`Bearer ${token}`,
        "Content-Type":"application/json"
      },
      body:JSON.stringify({videoId:v.id})
    });

    const j=await r.json();

    if(!r.ok){
      M(j.error||"Gagal membuka video");
      return;
    }

    U(j.url||"");
    M("");
  }

  return (
    <main className="wrap">
      <p><a href="/dashboard">← Dashboard</a></p>

      <section className="panel">
        <h1>{title}</h1>

        {current&&<>
          <h3>{current.title}</h3>
          {url
            ?<video className="video" controls playsInline src={url}/>
            :<p>{msg||"Memuat video..."}</p>
          }
        </>}

        {msg&&!url&&<p>{msg}</p>}

        {!videos.length&&!msg&&<p>Belum ada video di album ini.</p>}

        <div className="grid">
          {videos.map((v,i)=>(
            <button
              className="secondary"
              key={v.id}
              onClick={()=>pick(v)}
            >
              Video {i+1}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
