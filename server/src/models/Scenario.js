import mongoose from "mongoose";
const ScenarioSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 100 },
  workload: { type: mongoose.Schema.Types.Mixed, required: true },
  estimate: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true });
export default mongoose.models.Scenario || mongoose.model("Scenario", ScenarioSchema);
