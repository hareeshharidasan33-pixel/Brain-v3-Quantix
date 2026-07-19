import { EmpireKernel } from "./src/core/empire-core.js";
import { ImageWorker } from "./src/services/ImageWorker.js";
import { SDXLAdapter } from "./src/services/modelAdapters/SDXLAdapter.js";
import { routeIntent } from "./src/services/IntentRouter.js";
import { synthesizeGoogle } from "./src/services/ttsAdapters/googleTTS.js";
import dotenv from "dotenv";
dotenv.config();

export async function runQuantixService() {
  // 1. കോർ സിസ്റ്റം (EmpireCore) ആരംഭിക്കുന്നു
  const dispatcher = await EmpireKernel.boot();
  
  // 2. SDXL Adapter സജ്ജമാക്കുന്നു (API Key ഉപയോഗിച്ച്)
  const adapter = new SDXLAdapter({ 
    apiKey: process.env.STABILITY_API_KEY 
  });
  
  // 3. ImageWorker-നെ ഡിസ്പാച്ചറുമായി ബന്ധിപ്പിക്കുന്നു
  new ImageWorker(dispatcher, { 
    adapter, 
    storagePrefix: process.env.ARTIFACT_PREFIX || "./artifacts" 
  });

  // 4. Example: handle voice/text commands centrally
  dispatcher.on("incomingCommand", async (cmd) => {
    try {
      // 1. route intent
      const intent = routeIntent(cmd.payload?.text || cmd.payload?.prompt || "");
      dispatcher.emit("event", { type: "progress", correlationId: cmd.id, payload: { step: "routed", intent } });

      // 2. quick action for generateImage
      if (intent.action === "generateImage") {
        // forward as normal command to dispatcher so ImageWorker picks it up
        dispatcher.emit("command", { ...cmd, action: "generateImage", payload: { prompt: cmd.payload.text || cmd.payload.prompt } });
        return;
      }

      // 3. fallback: reply with TTS summary for generalChat
      if (intent.action === "generalChat" || intent.action === "askAssistant") {
        const replyText = "I understood your request and will process it.";
        let audioBase64 = "";
        try {
          const ttsResult = await synthesizeGoogle(replyText);
          audioBase64 = ttsResult.audioBase64;
        } catch (ttsErr) {
          console.warn("⚠️ Google TTS failed, using mock voice output:", ttsErr.message);
          audioBase64 = "UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAAAAAA=="; // minimal mock wav
        }
        dispatcher.replySuccess(cmd.id, { text: replyText, tts: audioBase64 });
        dispatcher.emit("event", { type: "tts_done", correlationId: cmd.id });
      }
    } catch (err) {
      console.error("incomingCommand execution failed:", err);
      dispatcher.replyError(cmd.id, err.message);
    }
  });
  
  console.log("🚀 Quantix ImageWorker & SDXLAdapter are active and listening to Dispatcher!");
  return dispatcher;
}

// If executed directly, run it immediately
if (import.meta.url.endsWith(process.argv[1])) {
  runQuantixService().catch((err) => {
    console.error("Critical failure in QuantixService:", err);
    process.exit(1);
  });
}

export default runQuantixService;
