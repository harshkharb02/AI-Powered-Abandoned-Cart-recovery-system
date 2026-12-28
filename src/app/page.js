import Link from "next/link";
import {auth} from "@/auth";
import {FiArrowRight,FiPhoneCall,FiShoppingBag,FiBarChart2,FiCheck} from "react-icons/fi";
import s from "./recovery.module.css";
export default async function Home(){
  const session=await auth();
  return <div className={s.shell}>
    <nav className={s.nav}><img src="/logo.svg" width="124" alt="Skiddly"/>
      <Link href={session?"/dashboard":"/auth"}>{session?"Dashboard":"Sign in"} <FiArrowRight/></Link></nav>
    <main className={s.wrap}>
      <div className={s.hero}>
        <div><div className={s.label}>Voice AI for Shopify</div>
          <h1>Give abandoned carts a <em>second chance.</em></h1>
          <p>Find out why shoppers left, answer their questions by phone and track which conversations bring them back.</p>
          <Link className={s.primary} href="/demo">Try demo <FiArrowRight/></Link>
          <small>No sign-up required · Simulated calls</small>
        </div>
        <div className={s.stage}><div className={s.panel}>
          <div className={s.row}><b>Maya · Voice agent</b><small>Sample call</small></div>
          <div className={s.wave} aria-hidden>{Array.from({length:53},(_,i)=><i key={i} style={{height:Math.round(9+Math.abs(Math.sin(i*.33)*Math.cos(i*.91))*64)+"%"}}/>)}</div>
          <div className={s.customer}>“Will my sneakers arrive before Friday?”</div>
          <div className={s.agent}>“Express delivery gets them to you by Thursday.”</div>
          <div className={s.row}><b className={s.good}><FiCheck/> Order recovered</b><b>₹3,499</b></div>
        </div></div>
      </div>
      <div className={s.steps}>{[[FiShoppingBag,"Find missed checkouts","Review each shopper’s cart and the value left behind."],[FiPhoneCall,"Replay a conversation","See how the agent handles delivery questions, returns and a polite no."],[FiBarChart2,"Measure recovery","Track completed orders and recovered revenue as calls finish."]].map(([Icon,title,copy])=><section key={title}><Icon/><h2>{title}</h2><p>{copy}</p></section>)}</div>
      <footer><Link href="/privacy-policies">Privacy</Link><Link href="/terms-and-conditions">Terms</Link><Link href="/contact">Contact</Link><a href="https://github.com/harshkharb02/AI-Powered-Abandoned-Cart-recovery-system/tree/deploy/full-next-app">GitHub ↗</a></footer>
    </main></div>;
}
