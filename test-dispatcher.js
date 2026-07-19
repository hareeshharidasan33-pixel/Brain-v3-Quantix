import { EmpireKernel } from "./src/core/empire-core.js";

async function testDispatcher() {
  console.log("🚀 Dispatcher Test Starting…");

  const dispatcher = await EmpireKernel.boot();

  // Quantix mock receiver
  dispatcher.on("incomingCommand", (cmd) => {
    if (cmd.type === "TEST") {
      setTimeout(() => {
        dispatcher.emit(`resp:${cmd.id}`, { ok: true, message: "Dispatcher working" });
        setTimeout(() => {
          console.log("\n[Quantix] TEST command received");
          console.log(`[Quantix] Replying to ${cmd.id}`);
        }, 50);
      }, 50);
    }
  });

  // 1. Listen for response
  dispatcher.on("resp:test123", (payload) => {
    console.log("✔️ Response received:", payload);
  });

  // 2. Listen for error
  dispatcher.on("err:test123", (err) => {
    console.log("❌ Error received:", err);
  });

  // 3. Emit a command
  dispatcher.emit("incomingCommand", {
    id: "test123",
    type: "TEST",
    payload: { text: "Dispatcher test event" }
  });

  console.log("📡 Command emitted → waiting for response…");
}

testDispatcher();
