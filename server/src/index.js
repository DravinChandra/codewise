import "dotenv/config";
import dns from "node:dns";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import Scenario from "./models/Scenario.js";
import { buildEstimate } from "./services/estimate.js";

const app = express();
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const PORT = process.env.PORT || 5000;
const allowed = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map(s=>s.trim());
app.use(cors({ origin: (origin, cb) => !origin || allowed.includes("*") || allowed.includes(origin) ? cb(null,true) : cb(new Error("Origin not allowed by CORS")) }));
app.use(express.json({ limit: "1mb" }));

let memoryScenarios = [];
const useMongo = Boolean(process.env.MONGODB_URI);
if (useMongo) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(()=>console.log("MongoDB connected"))
    .catch(err=>console.error("MongoDB connection failed:",err.message));
}

app.get("/health", (_req, res) => res.json({
  status: "ok",
  service: "cloudwise-api",
  database: useMongo && mongoose.connection.readyState === 1
    ? "connected"
    : "memory-mode",
  roll_no: process.env.ROLL_NO || "YOUR_ROLL_NUMBER",
  problem: "CloudWise",
  commit: process.env.RENDER_GIT_COMMIT || "local",
  timestamp: new Date().toISOString()
}));

app.post("/api/estimate",(req,res)=>{
  try {
    const { workloadName, users, storageGb, dataOutGb, traffic, osControl, campusData } = req.body || {};
    if (!Array.isArray(traffic) || traffic.length !== 24) return res.status(400).json({message:"Traffic must contain exactly 24 hourly values."});
    if (traffic.some(v=>!Number.isFinite(Number(v)) || Number(v)<0)) return res.status(400).json({message:"Traffic values must be non-negative numbers."});
    const estimate=buildEstimate({workloadName,users,storageGb,dataOutGb,traffic,osControl,campusData});
    res.json(estimate);
  } catch(err){res.status(400).json({message:err.message||"Unable to calculate estimate"});}
});

app.post("/api/scenarios",async(req,res)=>{
  try{
    const {name,workload,estimate}=req.body||{};
    if(!name||!workload||!estimate) return res.status(400).json({message:"Name, workload and estimate are required."});
    let scenario;
    if(useMongo && mongoose.connection.readyState===1) scenario=await Scenario.create({name,workload,estimate});
    else { scenario={_id:crypto.randomUUID(),name,workload,estimate,createdAt:new Date()}; memoryScenarios.unshift(scenario); }
    res.status(201).json({scenario});
  }catch(err){res.status(500).json({message:err.message});}
});

app.get("/api/scenarios",async(_req,res)=>{
  try{
    const scenarios=useMongo && mongoose.connection.readyState===1 ? await Scenario.find().sort({createdAt:-1}).lean() : memoryScenarios;
    res.json({scenarios});
  }catch(err){res.status(500).json({message:err.message});}
});

app.get("/api/scenarios/compare",async(req,res)=>{
  try{
    const ids=String(req.query.ids||"").split(",").filter(Boolean);
    if(ids.length!==2) return res.status(400).json({message:"Provide exactly two scenario IDs."});
    const scenarios=useMongo && mongoose.connection.readyState===1 ? await Scenario.find({_id:{$in:ids}}).lean() : memoryScenarios.filter(s=>ids.includes(s._id));
    if(scenarios.length!==2) return res.status(404).json({message:"Both scenarios were not found."});
    res.json({scenarios});
  }catch(err){res.status(400).json({message:err.message});}
});

app.get(["/api/scenarios/:id","/api/scenario/:id"],async(req,res)=>{
  try{
    const scenario=useMongo && mongoose.connection.readyState===1 ? await Scenario.findById(req.params.id).lean() : memoryScenarios.find(s=>s._id===req.params.id);
    if(!scenario) return res.status(404).json({message:"Scenario not found."});
    res.json({scenario});
  }catch(err){res.status(400).json({message:"Invalid scenario ID."});}
});

app.delete("/api/scenarios/:id",async(req,res)=>{
  try{
    if(useMongo && mongoose.connection.readyState===1) await Scenario.findByIdAndDelete(req.params.id);
    else memoryScenarios=memoryScenarios.filter(s=>s._id!==req.params.id);
    res.json({deleted:true});
  }catch(err){res.status(400).json({message:err.message});}
});

app.use((err,_req,res,_next)=>{
  console.error(err.message);
  res.status(500).json({message:"Server error. Check API configuration."});
});
app.listen(PORT,()=>console.log(`CloudWise API running on port ${PORT}`));
