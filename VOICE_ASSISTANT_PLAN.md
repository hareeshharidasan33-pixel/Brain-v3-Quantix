# Voice Assistant Integration Plan - EmpireOS

## 1. Overview
**Goal:** Build a modular, security-centric voice pipeline: Wake Word → ASR → NLU/Dialog Manager → Agent/Orchestrator → Executors → TTS.
**Constraints:** Human-in-the-loop, multi-factor confirmation, and immutable audits for critical state transitions.

## 2. Components to add in EmpireOS Backend
- `wake_service.js`: Wake word engine.
- `asr_service.js`: Speech-to-Text Whisper bridge.
- `nlu_service.js`: Intent classification engine.
- `dialog_manager.js`: Session and confidence thresholds.
- `agent_orchestrator.js`: Policy enforcement & routing.
- `executors/mcp_executor.js` & `figma_executor.js`: Idempotent action controllers.
- `tts_service.js`: Text-to-Speech caching bridge.
- `audit_logger.js`: Cryptographically backed log.

## 3. Minimal intents for MVP
- **StatusQuery**: "What’s the system status?" → returns `/api/mcp/status`.
- **StartStopApp**: "Start Quantix" / "Stop Figma Sync" → calls `/api/mcp/apps/:id/toggle` with confirmation.
- **DesignImport**: "Import Figma file KEY" → calls `/api/figma/import` (requires fileKey slot).
- **RunAnalysis**: "Analyze market with budget X" → `/api/business/analyze` (requires confirmation for actions that cost).
- **VoiceCommand**: freeform routed to `/api/aichamber/voice` for conversational replies.
- **SecurityToggle**: "Enable sandbox mode" → `/api/security/settings` with confirmation and audit.

## 4. API Contracts and Safety Rules
### Executor Contract (JSON):
```json
{
  "request": { "intent": "StatusQuery", "slots": {}, "userId": "user_01", "sessionId": "sess_100", "confidence": 0.96 }
}
```

## 5. Deployment and Monitoring
Deploy assistant services as separate modules. Realtime monitoring metrics:
- request rate, avg latency, 95th percentile latency, confidence histogram, error rate.
- alerts for low confidence surge and TTS failures.
