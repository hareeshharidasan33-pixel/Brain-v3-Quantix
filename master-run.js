import { EmpireKernel } from "./src/core/empire-core.js";
import runQuantixService from "./runQuantixService.js";
import "./server.ts";

async function masterBoot() {
  console.log("🚀 ASTER QUANTIX BRAIN — MASTER BOOT STARTING...");
  
  // 1. Empire OS Kernel Boot
  const dispatcher = await EmpireKernel.boot();
  console.log("✔️ EmpireKernel Booted");

  // 2. Quantix AI Service Boot
  await runQuantixService();
  console.log("✔️ QuantixService Activated");

  // 3. System READY State
  const state = dispatcher.getState ? dispatcher.getState() : "STATE API Missing";
  console.log("🔥 SYSTEM READY");
  console.log(state);

  console.log("💠 Empire OS + Quantix AI FULLY ONLINE 💠");
}

masterBoot().catch((err) => {
  console.error("❌ MASTER BOOT FAILED:", err);
});
