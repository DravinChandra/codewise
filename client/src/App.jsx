import React, { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, ArrowDownRight, ArrowUpRight, Cloud, Cpu, Database, Download, GitCompareArrows, Gauge, LayoutDashboard, Plus, Save, Server, Share2, Sparkles, Trash2, TrendingUp, Zap } from "lucide-react";
import { jsPDF } from "jspdf";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const defaultTraffic = [18,14,12,10,9,12,22,38,52,64,72,80,76,70,66,72,84,96,88,74,58,42,30,22];
const initial = { workloadName:"College ERP", users:800, storageGb:100, dataOutGb:250, osControl:false, campusData:false, traffic:defaultTraffic };
const money = n => "₹" + Math.round(Number(n)||0).toLocaleString("en-IN");
const num = n => Number(n||0).toLocaleString("en-IN");
const Card = ({ className = "", children }) => <section className={`card ${className}`}>{children}</section>;
const Metric = ({label,value,sub,icon:Icon,positive}) => <Card className="metric"><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{sub}</small></Card>;

function App(){
  const [page,setPage] = useState("Overview");
  const [form,setForm] = useState(initial);
  const [result,setResult] = useState(null);
  const [scenarios,setScenarios] = useState([]);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [compare,setCompare] = useState([]);
  const [shared,setShared] = useState(null);

  const patch = (key,value) => setForm(f=>({...f,[key]:value}));
  async function estimate(payload=form){
    setBusy(true); setNotice("");
    try {
      const r=await fetch(`${API}/api/estimate`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const data=await r.json(); if(!r.ok) throw new Error(data.message||"Estimate failed");
      setResult(data); setPage("Overview");
    } catch(e){ setNotice(`Could not reach API: ${e.message}. Start the backend and try again.`); }
    finally{setBusy(false);}
  }
  async function loadScenarios(){
    try { const r=await fetch(`${API}/api/scenarios`); const d=await r.json(); if(r.ok) setScenarios(d.scenarios||[]); }
    catch { /* API notice is shown on actions */ }
  }
  useEffect(()=>{ loadScenarios(); const id=new URLSearchParams(location.search).get("scenario"); if(id) openScenario(id); },[]);
  async function saveScenario(){
    if(!result){await estimate(); return;}
    try{
      const r=await fetch(`${API}/api/scenarios`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:form.workloadName,workload:form,estimate:result})});
      const d=await r.json(); if(!r.ok) throw new Error(d.message||"Save failed");
      setNotice("Scenario saved successfully."); loadScenarios();
    }catch(e){setNotice(e.message);}
  }
  async function openScenario(id){
    try{const r=await fetch(`${API}/api/scenarios/${id}`);const d=await r.json();if(!r.ok)throw new Error(d.message);setForm(d.scenario.workload);setResult(d.scenario.estimate);setShared(d.scenario);setPage("Overview");}
    catch(e){setNotice(e.message||"Scenario could not be loaded.");}
  }
  async function deleteScenario(id){
    try{const r=await fetch(`${API}/api/scenarios/${id}`,{method:"DELETE"});if(!r.ok)throw new Error("Delete failed");loadScenarios();}
    catch(e){setNotice(e.message);}
  }
  async function compareScenarios(){
    if(compare.length!==2){setNotice("Select exactly two scenarios to compare.");return;}
    try{const r=await fetch(`${API}/api/scenarios/compare?ids=${compare.join(",")}`);const d=await r.json();if(!r.ok)throw new Error(d.message);setShared({comparison:d.scenarios});setPage("Compare");}
    catch(e){setNotice(e.message);}
  }
  function shareScenario(id){
    const url=`${location.origin}/?scenario=${id}`;
    navigator.clipboard?.writeText(url); setNotice("Shareable scenario URL copied (if clipboard permission is available).");
  }
  function exportPdf(){
    if(!result)return;
    const pdf=new jsPDF(); pdf.setFontSize(20);pdf.text("CloudWise — Workload Estimate",16,20);
    pdf.setFontSize(11); const lines=[
      `Workload: ${form.workloadName}`,`Recommended service model: ${result.recommendation.serviceModel}`,
      `Deployment model: ${result.recommendation.deploymentModel}`,`Reason: ${result.recommendation.reason}`,
      `Estimated on-demand IaaS: ${money(result.costs.onDemandIaas.total)}`,
      `Reserved IaaS: ${money(result.costs.reservedIaas.total)}`,`PaaS: ${money(result.costs.paas.total)}`,
      `SaaS: ${money(result.costs.saas.total)}`,`On-premise: ${money(result.costs.onPremise.total)}`,
      `Autoscaling saving vs fixed peak: ${money(result.scaling.savings)}`,
      `SLA breach hours due to one-hour scale-up delay: ${result.scaling.breachHours.join(", ")||"None"}`
    ];
    let y=36;lines.forEach(t=>{const wrapped=pdf.splitTextToSize(t,175);pdf.text(wrapped,16,y);y+=wrapped.length*7+3;});
    pdf.save("cloudwise-estimate.pdf");
  }
  const nav=[["Overview",LayoutDashboard],["Workload",Activity],["Cost Analysis",TrendingUp],["Auto Scaling",Zap],["Scenarios",Database],["Compare",GitCompareArrows],["How We Decide",Sparkles]];
  const chartData=result?.scaling?.hours||[];
  const selectedCompare=shared?.comparison||[];

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Cloud size={23}/></div><div><b>CloudWise</b><small>INTELLIGENT CLOUD ADVISOR</small></div></div>
      <div className="workspace"><span className="dot"/> ABES Cloud Workspace <span className="chevron">⌄</span></div>
      <p className="nav-label">WORKSPACE</p>
      {nav.map(([name,Icon])=><button key={name} className={`nav-item ${page===name?"active":""}`} onClick={()=>setPage(name)}><Icon size={17}/>{name}{name==="Scenarios"&&<span className="nav-count">{scenarios.length}</span>}</button>)}
      <div className="sidebar-bottom"><div className="status"><span className="dot"/> Simulation engine ready</div><small>ABES Cloud · Fictional rate card</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="breadcrumb">Workspace</span><span className="slash">/</span><b>{page}</b></div><div className="top-actions"><span className="live-pill"><i/> Simulation mode</span><div className="avatar">DC</div></div></header>
      <div className="content">
        {notice&&<div className="notice"><span>{notice}</span><button onClick={()=>setNotice("")}>×</button></div>}
        {page==="Overview"&&<><div className="page-heading"><div><div className="eyebrow">CLOUD INTELLIGENCE / OVERVIEW</div><h1>Cloud overview</h1><p>Understand your workload. Choose the right cloud. Spend smarter.</p></div><button className="btn primary" onClick={()=>setPage("Workload")}><Plus size={16}/> New estimate</button></div>
          {!result?<Card className="welcome"><div className="welcome-icon"><Cloud size={30}/></div><h2>Your cloud decisions, made clearer.</h2><p>Start with a workload profile to get a service-model recommendation, monthly cost comparison and 24-hour elasticity simulation.</p><button className="btn primary" onClick={()=>setPage("Workload")}>Configure workload <ArrowUpRight size={16}/></button></Card>:
          <><div className="hero-strip"><div><span className="eyebrow">RECOMMENDED ARCHITECTURE</span><h2>{result.recommendation.serviceModel} <span>+</span> {result.recommendation.deploymentModel} cloud</h2><p>{result.recommendation.reason}</p></div><div className="hero-badge"><Sparkles size={16}/> Rule-based recommendation</div></div>
          <div className="metrics-grid"><Metric label="Recommended model" value={result.recommendation.serviceModel} sub={result.recommendation.deploymentModel+" deployment"} icon={Cloud}/><Metric label="Lowest estimated option" value={money(result.costs.lowest.total)} sub={result.costs.lowest.name+" / month"} icon={TrendingUp}/><Metric label="Scaling savings" value={money(result.scaling.savings)} sub={`${result.scaling.savingsPercent}% vs fixed peak`} icon={ArrowDownRight}/><Metric label="SLA breach hours" value={result.scaling.breachHours.length} sub="Due to 1-hour scale-up delay" icon={Gauge}/></div>
          <div className="two-col"><Card><div className="card-heading"><div><h3>24-hour workload traffic</h3><p>Requests per second by hour</p></div><span className="tag">LIVE MODEL</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6687ff" stopOpacity={.28}/><stop offset="100%" stopColor="#6687ff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#e9edf5"/><XAxis dataKey="hour" tickFormatter={v=>`${v}:00`} tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip/><Area type="monotone" dataKey="requests" stroke="#6484f5" fill="url(#trafficFill)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></Card>
          <Card><div className="card-heading"><div><h3>Monthly cost snapshot</h3><p>ABES Cloud fictional rate card</p></div></div><div className="cost-list">{Object.entries(result.costs.options).map(([key,v])=><div className="cost-row" key={key}><span>{v.name}</span><b>{money(v.total)}</b></div>)}</div><button className="text-button" onClick={()=>setPage("Cost Analysis")}>View full cost analysis <ArrowUpRight size={14}/></button></Card></div>
          <div className="bottom-actions"><button className="btn secondary" onClick={saveScenario}><Save size={16}/> Save scenario</button><button className="btn secondary" onClick={exportPdf}><Download size={16}/> Export PDF</button><button className="btn secondary" onClick={()=>setPage("Auto Scaling")}>Explore scaling <ArrowUpRight size={16}/></button></div></>}
        </>}
        {page==="Workload"&&<><div className="page-heading"><div><div className="eyebrow">CONFIGURATION</div><h1>Workload analyzer</h1><p>Describe your application and traffic pattern.</p></div><button className="btn primary" disabled={busy} onClick={()=>estimate()}>{busy?"Calculating…":"Generate estimate"} <ArrowUpRight size={16}/></button></div>
          <div className="form-layout"><Card><h3>Workload profile</h3><p className="muted">Basic information about the workload you want to deploy.</p><label>Workload name<input value={form.workloadName} onChange={e=>patch("workloadName",e.target.value)}/></label><div className="form-grid"><label>Expected users<input type="number" min="1" value={form.users} onChange={e=>patch("users",+e.target.value)}/></label><label>Storage required (GB)<input type="number" min="0" value={form.storageGb} onChange={e=>patch("storageGb",+e.target.value)}/></label><label>Monthly data transfer out (GB)<input type="number" min="0" value={form.dataOutGb} onChange={e=>patch("dataOutGb",+e.target.value)}/></label></div><div className="checks"><label className="check"><input type="checkbox" checked={form.osControl} onChange={e=>patch("osControl",e.target.checked)}/> I need OS-level control <small>May favour IaaS.</small></label><label className="check"><input type="checkbox" checked={form.campusData} onChange={e=>patch("campusData",e.target.checked)}/> Data must stay on campus <small>May favour private or hybrid deployment.</small></label></div></Card>
          <Card><div className="card-heading"><div><h3>24-hour traffic curve</h3><p>Requests per second for each hour. Adjust the template values.</p></div><button className="text-button" onClick={()=>patch("traffic",defaultTraffic)}>Reset template</button></div><div className="traffic-grid">{form.traffic.map((v,i)=><label key={i}><small>{String(i).padStart(2,"0")}:00</small><input type="number" min="0" value={v} onChange={e=>patch("traffic",form.traffic.map((x,j)=>i===j?Math.max(0,+e.target.value):x))}/></label>)}</div><div className="chart traffic-preview"><ResponsiveContainer width="100%" height="100%"><BarChart data={form.traffic.map((requests,hour)=>({hour,requests}))}><CartesianGrid strokeDasharray="3 3" stroke="#e9edf5"/><XAxis dataKey="hour"/><YAxis/><Tooltip/><Bar dataKey="requests" fill="#6888f7" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></Card></div>
        </>}
        {page==="Cost Analysis"&&<><div className="page-heading"><div><div className="eyebrow">FINOPS / COST MODELLING</div><h1>Cost analysis</h1><p>Compare five hosting approaches over a 30-day month.</p></div><button className="btn primary" onClick={()=>result?exportPdf():setPage("Workload")}><Download size={16}/> Export report</button></div>{result?<><div className="cost-cards">{Object.entries(result.costs.options).map(([k,v])=><Card key={k}><span className="muted">{v.name}</span><h2>{money(v.total)}</h2><small>per 30-day month</small><div className="breakdown"><div><span>Compute</span><b>{money(v.compute)}</b></div><div><span>Storage</span><b>{money(v.storage)}</b></div><div><span>Transfer</span><b>{money(v.transfer)}</b></div></div></Card>)}</div><Card><h3>Cost comparison</h3><div className="chart tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.values(result.costs.options)}><CartesianGrid strokeDasharray="3 3" stroke="#e9edf5"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis/><Tooltip formatter={v=>money(v)}/><Bar dataKey="total" fill="#6888f7" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></Card></>:<Empty onClick={()=>setPage("Workload")}/>}</>}
        {page==="Auto Scaling"&&<><div className="page-heading"><div><div className="eyebrow">ELASTICITY / SIMULATOR</div><h1>Auto-scaling simulator</h1><p>See how delayed capacity affects workload availability and cost.</p></div><button className="btn primary" onClick={()=>result?setPage("Workload"):setPage("Workload")}>Edit traffic</button></div>{result?<><div className="metrics-grid"><Metric label="Peak traffic" value={`${result.scaling.peakRequests} req/s`} sub={`At hour ${result.scaling.peakHour}:00`} icon={Activity}/><Metric label="Peak instances" value={result.scaling.peakInstances} sub="Required at peak hour" icon={Server}/><Metric label="Autoscaled compute" value={money(result.scaling.scaledCompute)} sub="Estimated monthly compute" icon={Cpu}/><Metric label="Over-provisioning waste" value={`${result.scaling.wastePercent}%`} sub="Compared with fixed peak" icon={Gauge}/></div><Card><div className="card-heading"><div><h3>Required vs provisioned instances</h3><p>New capacity becomes active from the next hour.</p></div><span className="tag">70% UTILISATION</span></div><div className="chart tall"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#e9edf5"/><XAxis dataKey="hour" tickFormatter={v=>`${v}:00`}/><YAxis allowDecimals={false}/><Tooltip/><Legend/><Area type="stepAfter" dataKey="requiredInstances" name="Required" stroke="#6687ff" fill="#6687ff" fillOpacity={.12}/><Area type="stepAfter" dataKey="provisionedInstances" name="Provisioned" stroke="#22a78a" fill="#22a78a" fillOpacity={.10}/></AreaChart></ResponsiveContainer></div></Card><Card><h3>SLA breach details</h3>{result.scaling.breachHours.length?<p className="warning-text">Capacity shortfall occurs at hours: {result.scaling.breachHours.map(h=>`${h}:00`).join(", ")}. A one-hour delay means the newly requested capacity is not available during that hour.</p>:<p className="success-text">No SLA breach hours in this traffic pattern.</p>}</Card></>:<Empty onClick={()=>setPage("Workload")}/>}</>}
        {page==="Scenarios"&&<><div className="page-heading"><div><div className="eyebrow">SAVED WORKLOADS</div><h1>Scenario library</h1><p>Save, revisit and share your cloud estimates.</p></div><button className="btn primary" onClick={()=>setPage("Workload")}><Plus size={16}/> New scenario</button></div><Card><div className="table-wrap"><table><thead><tr><th>Scenario</th><th>Recommendation</th><th>Deployment</th><th>Monthly low</th><th>Actions</th></tr></thead><tbody>{scenarios.map(s=><tr key={s._id}><td><b>{s.name}</b><small>{new Date(s.createdAt).toLocaleDateString()}</small></td><td>{s.estimate?.recommendation?.serviceModel||"—"}</td><td>{s.estimate?.recommendation?.deploymentModel||"—"}</td><td>{money(s.estimate?.costs?.lowest?.total)}</td><td><div className="row-actions"><button title="Open" onClick={()=>openScenario(s._id)}>Open</button><button title="Copy share link" onClick={()=>shareScenario(s._id)}><Share2 size={15}/></button><button title="Delete" onClick={()=>deleteScenario(s._id)}><Trash2 size={15}/></button><label className="compare-check"><input type="checkbox" checked={compare.includes(s._id)} onChange={e=>setCompare(a=>e.target.checked?[...a.filter(x=>x!==s._id),s._id]:a.filter(x=>x!==s._id))}/> Compare</label></div></td></tr>)}</tbody></table>{!scenarios.length&&<div className="empty-inline">No saved scenarios yet. Generate an estimate and save it.</div>}</div><div className="table-footer"><span>{scenarios.length} saved scenarios</span><button className="btn secondary" disabled={compare.length!==2} onClick={compareScenarios}>Compare selected ({compare.length}/2)</button></div></Card></>}
        {page==="Compare"&&<><div className="page-heading"><div><div className="eyebrow">DECISION SUPPORT</div><h1>Scenario comparison</h1><p>Compare two saved workloads side by side.</p></div><button className="btn secondary" onClick={()=>setPage("Scenarios")}>Back to scenarios</button></div>{selectedCompare.length===2?<Card><div className="compare-grid">{selectedCompare.map(s=><div key={s._id}><h3>{s.name}</h3><h2>{s.estimate.recommendation.serviceModel}</h2><p>{s.estimate.recommendation.deploymentModel}</p><div className="breakdown">{Object.values(s.estimate.costs.options).map(o=><div><span>{o.name}</span><b>{money(o.total)}</b></div>)}</div></div>)}</div></Card>:<Empty onClick={()=>setPage("Scenarios")} label="Select two scenarios in the library to compare."/>}</>}
        {page==="How We Decide"&&<><div className="page-heading"><div><div className="eyebrow">TRANSPARENCY / RULE ENGINE</div><h1>How we decide</h1><p>Every recommendation is based on visible, explainable rules.</p></div></div><div className="rules-grid"><Card><div className="rule-icon"><Server/></div><h3>IaaS</h3><p>Recommended when OS-level control is required. It offers control over virtual machines, operating systems and infrastructure.</p></Card><Card><div className="rule-icon"><Zap/></div><h3>PaaS</h3><p>Recommended when OS-level control is not required. It reduces infrastructure management and supports managed application deployment.</p></Card><Card><div className="rule-icon"><Cloud/></div><h3>SaaS</h3><p>Suitable for ready-to-use software consumed by users. In this advisor, the SaaS option is included in the fictional cost comparison.</p></Card><Card><div className="rule-icon"><Database/></div><h3>Private / Hybrid</h3><p>If data must remain on campus, private cloud is recommended. If OS control is also required, hybrid is recommended to balance local control and cloud elasticity.</p></Card><Card><div className="rule-icon"><Gauge/></div><h3>Public cloud</h3><p>Recommended for general workloads without a campus-only data constraint.</p></Card><Card><div className="rule-icon"><Activity/></div><h3>Elasticity formula</h3><p>Instances needed = max(1, ceiling(requests/sec ÷ (instance capacity × 70%))). Scale-up takes one hour.</p></Card></div><Card><h3>Model assumptions</h3><ul className="assumptions"><li>30-day month = 720 hours.</li><li>Target utilisation is 70% per instance.</li><li>Minimum one instance is maintained for every hour.</li><li>Scale-up capacity is available from the next hour, not immediately.</li><li>All prices use the fictional ABES Cloud rate card and are estimates only.</li></ul></Card></>}
        <footer>CloudWise <span>·</span> ABES Cloud simulation <span>·</span> No real cloud resources are provisioned</footer>
      </div>
    </main>
  </div>;
}
function Empty({onClick,label="Generate an estimate first to see this section."}){return <Card className="empty"><div className="welcome-icon"><Cloud size={26}/></div><h3>Nothing to display yet</h3><p>{label}</p><button className="btn primary" onClick={onClick}>Configure workload</button></Card>}
export default App;