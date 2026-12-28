"use client";

import {useState, useEffect, useRef} from "react";
import Link from "next/link";
import {FiArrowLeft, FiPhoneCall, FiRefreshCw, FiDownload, FiSearch} from "react-icons/fi";
import TrendChart from "@/components/TrendChart";
import {carts, initial, money, summary} from "@/lib/sampleRecovery";
import s from "../recovery.module.css";

export default function Demo(){
  const [done,setDone]=useState(initial);
  const [id,select]=useState(0);
  const [step,advance]=useState(0);
  const [query,search]=useState("");
  const [filter,change]=useState("All");
  const [range,setRange]=useState(7);
  const detail=useRef(null);
  const cart=carts[id], finished=done.includes(id);
  const stats=summary(done);
  const status=c=>!done.includes(c.id)?"Pending":c.won?"Recovered":"Declined";
  const visible=carts.filter(c=>(filter==="All"||status(c)===filter)&&(c.name+" "+c.item).toLowerCase().includes(query.trim().toLowerCase()));
  const transcript=[["Maya","Hi "+cart.name+", it’s Maya from the store. Can I help with your checkout?"],[cart.name,cart.question],["Maya",cart.reply],[cart.name,cart.answer]];
  useEffect(()=>{
    if(!step) return;
    const timer=setTimeout(()=>{
      if(step<4) advance(step+1);
      else {setDone(prev=>[...prev,id]);advance(0);}
    },1100);
    return ()=>clearTimeout(timer);
  },[step,id]);
  function choose(next){
    advance(0); select(next);
    if(window.innerWidth<800) detail.current?.scrollIntoView({block:"start"});
  }
  const data=Array.from({length:range},(_,i)=>{
    const offset=range-i-1;
    const date=new Date();date.setDate(date.getDate()-offset);
    return {date:offset?date.toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"Today",value:offset?1+(offset*13+Math.floor(offset/3))%7:stats.wins};
  });
  const csv=["Customer,Product,Cart INR,Outcome",...visible.map(c=>[c.name,c.item,c.price,status(c)].join(","))].join("\n");
  return <div className={s.shell}>
    <nav className={s.nav}><Link href="/"><img src="/logo.svg" width="114" alt="Skiddly"/></Link>
      <Link href="/auth">Sign in <span aria-hidden>↗</span></Link></nav>
    <main className={s.wrap}>
      <div className={s.row}><div><div className={s.label}>Guest workspace · Sample store</div>
        <h1>Recovery dashboard</h1></div>
        <button onClick={()=>{advance(0);setDone(initial);select(0);search("");change("All");setRange(7)}}><FiRefreshCw/> Reset demo</button>
      </div>
      <p>Today’s sample carts. Choose a pending checkout to simulate a call. No real calls or orders are made.</p>
      <div className={s.metrics} aria-live="polite">{[["Revenue recovered",money(stats.revenue)],["Abandoned carts",carts.length],["Calls made",stats.calls],["Recovered orders",stats.wins],["Recovery rate",stats.rate+"%"]].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
      <div className={s.grid}>
        <section className={s.panel}>
          <div className={s.row}><h2>Checkout queue</h2><a download="sample-carts.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent(csv)}><FiDownload/> CSV</a></div>
          <div className={s.tools}><FiSearch/><input aria-label="Search carts" placeholder="Search carts" value={query} onChange={e=>search(e.target.value)}/>
            <select aria-label="Filter by outcome" value={filter} onChange={e=>change(e.target.value)}>{["All","Pending","Recovered","Declined"].map(v=><option key={v}>{v}</option>)}</select></div>
          {!visible.length&&<p>No matching carts. Try another search or filter.</p>}
          {visible.map(c=><button className={s.cart} key={c.id} aria-pressed={id===c.id} onClick={()=>choose(c.id)}>
            <span>{c.name}<small>{c.item}</small></span><span>{money(c.price)}<small className={status(c)==="Recovered"?s.good:""}>{id===c.id&&step?"In progress":status(c)}</small></span>
          </button>)}
        </section>
        <section className={s.panel} ref={detail}>
          <div className={s.label}>Maya · Simulated voice agent</div>
          <h2>{cart.item} · {money(cart.price)}</h2>
          <p>{cart.name} left before completing checkout.</p>
          <div aria-live="polite">{transcript.slice(0,finished?4:step||1).map(([speaker,line],i)=><div className={i%2?s.customer:s.agent} key={i}><b>{speaker}</b><br/>{line}</div>)}</div>
          {finished?<div className={s.result}><b>{cart.won?"Recovered "+money(cart.price):"Declined · No follow-up"}</b><p>Sample sentiment · {cart.won?"Positive":"Neutral"}</p></div>:
          step?<button onClick={()=>advance(0)}>Cancel simulation</button>:<button className={s.primary} onClick={()=>advance(1)}><FiPhoneCall/> Simulate call with {cart.name}</button>}
          <p><small>Scripted conversation. Select a completed cart to review its transcript. Refreshing resets the sample store.</small></p>
        </section>
      </div>
      <div className={s.row}><h2>Sample order history</h2><select aria-label="History period" value={range} onChange={e=>setRange(Number(e.target.value))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div>
      <TrendChart title="Recovered orders per day" data={data}/>
      <footer><Link href="/"><FiArrowLeft/> Skiddly home</Link>Recovery rate = recovered orders ÷ abandoned carts</footer>
    </main>
  </div>;
}
