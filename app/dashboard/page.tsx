
"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import Link from "next/link";
import {useRouter} from "next/navigation";

export default function Dashboard(){
  const [albums,A]=useState<any[]>([]);
  const [email,E]=useState("");
  const [active,V]=useState(false);
  const [role,R]=useState("member");
  const [profileMessage,PM]=useState("");
  const router=useRouter();

  useEffect(()=>{
    (async()=>{
      const {data:{session}}=await supabase.auth.getSession();

      if(!session){
        router.push("/");
        return;
      }

      E(session.user.email||"");

      const {data:p,error:profileError}=await supabase
        .from("profiles")
        .select("role")
        .eq("id",session.user.id)
        .single();

      if(profileError){
        PM(profileError.message);
        console.error(profileError);
      }else{
        R(String(p?.role||"member").trim().toLowerCase());
      }

      const {data:s}=await supabase
        .from("subscriptions")
        .select("id")
        .eq("user_id",session.user.id)
        .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
        .limit(1);

      V(!!s?.length);

      const {data:a,error:albumError}=await supabase
        .from("albums")
        .select("*")
        .order("created_at",{ascending:false});

      if(albumError){
        console.error(albumError);
      }

      A(a||[]);
    })();
  },[]);

  const isAdmin=role==="admin";

  return (
    <main className="wrap">
      <header className="row">
        <h2>VarroVGK_Member</h2>
        <button
          className="secondary"
          onClick={()=>supabase.auth.signOut().then(()=>router.push("/"))}
        >
          Logout
        </button>
      </header>

      <section className="panel">
        <h1>Dashboard</h1>
        <p>Login sebagai: {email}</p>
        <p>Role akun: {role}</p>

        {profileMessage&&
          <p>Gagal membaca profil: {profileMessage}</p>
        }

        <span className={active?"pill":""}>
          {active?"Member aktif":"Akses premium belum aktif"}
        </span>

        {!active&&!isAdmin&&
          <p>
            <Link href="/subscribe">
              Pilih paket 7 hari dan bayar →
            </Link>
          </p>
        }

        {isAdmin&&
          <p>
            <Link href="/admin">Panel Admin →</Link>
          </p>
        }
      </section>

      <section className="panel">
        <div className="row">
          <h2>Album</h2>
          <span className="muted">{albums.length} album</span>
        </div>

        <div className="grid">
          {albums.map(a=>(
            <Link
              key={a.id}
              href={isAdmin||active?`/album/${a.id}`:"/subscribe"}
              className="album"
            >
              <h3>{a.title}</h3>
              <p className="muted">{a.description}</p>
              Buka album →
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
