import { EmpireKernel } from "./src/core/empire-core.js";

async function bootTest() {
  console.log("🚀 EmpireKernel Boot Test Starting...");
  try {
    const dispatcher = await EmpireKernel.boot();
    console.log("✔️ Boot Successful");
    const state = dispatcher.getState ? dispatcher.getState() : "STATE API Missing";
    console.log("State:", state);
  } catch (err) {
    console.error("❌ Boot Failed:", err);
  }
}
bootTest();
