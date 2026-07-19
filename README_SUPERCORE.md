# EmpireOS AI Chamber & SuperCore — Project Scaffold & Integration Blueprint

This document compiles the complete codebase, configurations, deployment files, and safety policies for **EmpireOS AI Chamber & SuperCore**. Copy these blocks directly to bootstrap your production-grade Git repository or CI/CD pipelines.

---

## 📁 File Structure Overview

```text
/empireos-ai-chamber
  .env.example
  .gitignore
  package.json
  tsconfig.json
  README.md
  /agents
    llm-agent.ts
    runner.ts
  /sandbox
    package.json
    tsconfig.json
    src/
    tests/
  /docker
    Dockerfile.sandbox
  /.github
    /workflows
      ai-code-verify.yml
  /scripts
    bootstrap.sh
    run-local.sh
```

---

## 🌐 Root Files

### 🔧 `.env.example`
```env
LLM_API_URL=https://llm.example/api/v1/generate
LLM_API_KEY=replace_with_key
TELEMETRY_INGEST=mcp://telemetry/ingest
SANDBOX_TIMEOUT_MS=30000
ALLOW_AUTO_MERGE=false
```

### 🚫 `.gitignore`
```text
node_modules/
dist/
sandbox/node_modules/
.env
logs/
*.log
.DS_Store
```

### 📦 `package.json`
```json
{
  "name": "empireos-ai-chamber",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "tsc -p .",
    "start": "node dist/agents/runner.js",
    "agent:run": "node dist/agents/runner.js",
    "lint": "eslint . --ext .ts || true"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "eslint": "^8.0.0",
    "@types/node": "^18.0.0",
    "node-fetch": "^2.6.7"
  }
}
```

### ⚙️ `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["agents/**/*.ts", "scripts/**/*.ts"]
}
```

### 📖 `README.md`
```markdown
# EmpireOS AI Chamber

Scaffold for LLM-driven code generation + verification pipeline.

## Quick start
1. Copy files into a new repo.
2. Create `.env` from `.env.example` and set secrets.
3. Install deps: `npm ci`
4. Build: `npm run build`
5. Run agent locally: `node dist/agents/runner.js local-sample "implement fibonacci util with tests"`

## CI
Push to GitHub and add secrets: LLM_API_URL, LLM_API_KEY.
```

---

## 🤖 Agents

### 🧠 `agents/llm-agent.ts`
```typescript
// agents/llm-agent.ts
import fs from "fs";
import path from "path";
import fetch from "node-fetch";
import { execSync } from "child_process";

type Spec = { taskId: string; description: string; constraints?: string[] };

const LLM_API_URL = process.env.LLM_API_URL!;
const LLM_API_KEY = process.env.LLM_API_KEY!;
const SANDBOX_TIMEOUT_MS = Number(process.env.SANDBOX_TIMEOUT_MS || 30000);

async function callLLM(prompt: string) {
  const res = await fetch(LLM_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({ prompt, format: "json" })
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`LLM error ${res.status}: ${txt}`);
  }
  return res.text();
}

export async function generateAndVerify(spec: Spec) {
  const prompt = JSON.stringify({
    instruction: `Implement: ${spec.description}`,
    constraints: spec.constraints || [],
    output_schema: { files: [{ path: "string", content: "string" }] }
  });

  const llmRespText = await callLLM(prompt);
  let payload;
  try {
    payload = JSON.parse(llmRespText);
  } catch (e) {
    throw new Error("Invalid JSON from LLM: " + String(e));
  }

  const sandboxDir = path.resolve(__dirname, "../sandbox", spec.taskId);
  fs.rmSync(sandboxDir, { recursive: true, force: true });
  fs.mkdirSync(sandboxDir, { recursive: true });

  for (const f of payload.files) {
    const filePath = path.join(sandboxDir, f.path);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, f.content, "utf8");
  }

  try {
    execSync("npm ci", { cwd: sandboxDir, stdio: "inherit", timeout: SANDBOX_TIMEOUT_MS });
    execSync("npm run lint || true", { cwd: sandboxDir, stdio: "inherit", timeout: SANDBOX_TIMEOUT_MS });
    execSync("npm test -- --reporter json --reporter-options output=test-report.json", { cwd: sandboxDir, stdio: "inherit", timeout: SANDBOX_TIMEOUT_MS });
    const reportPath = path.join(sandboxDir, "test-report.json");
    const report = fs.existsSync(reportPath) ? fs.readFileSync(reportPath, "utf8") : "{}";
    return { status: "ok", report: JSON.parse(report) };
  } catch (e: any) {
    return { status: "failed", error: String(e) };
  }
}
```

### 🏃 `agents/runner.ts`
```typescript
// agents/runner.ts
import { generateAndVerify } from "./llm-agent";

const taskId = process.argv[2] || `task-${Date.now()}`;
const description = process.argv[3] || "sample: create util function and tests";

(async () => {
  console.log("Starting generateAndVerify", taskId);
  try {
    const res = await generateAndVerify({ taskId, description });
    console.log("Result:", JSON.stringify(res, null, 2));
    process.exit(res.status === "ok" ? 0 : 2);
  } catch (err: any) {
    console.error("Agent error:", err);
    process.exit(3);
  }
})();
```

---

## 🗄️ Sandbox Environment

### 📦 `sandbox/package.json`
```json
{
  "name": "sandbox",
  "version": "1.0.0",
  "scripts": {
    "lint": "eslint . || true",
    "test": "mocha --reporter spec"
  },
  "devDependencies": {
    "mocha": "^10.0.0",
    "eslint": "^8.0.0"
  }
}
```

### ⚙️ `sandbox/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "strict": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

---

## 🐳 Docker Setup

### ⚙️ `docker/Dockerfile.sandbox`
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY sandbox/package.json sandbox/package-lock.json ./
RUN npm ci --production
COPY sandbox ./
CMD ["node", "dist/runner.js"]
```

---

## 🐙 CI/CD Integration

### 📋 `.github/workflows/ai-code-verify.yml`
```yaml
name: ai-code-verify
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 18
      - name: Install root deps
        run: npm ci
      - name: Build agents
        run: npm run build
      - name: Run Agent (sandbox)
        env:
          LLM_API_URL: ${{ secrets.LLM_API_URL }}
          LLM_API_KEY: ${{ secrets.LLM_API_KEY }}
          SANDBOX_TIMEOUT_MS: 30000
        run: node ./dist/agents/runner.js ci-sample "create a small util and tests"
      - name: Upload logs
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: sandbox-logs
          path: sandbox || .
```

---

## 📜 Shell Scripts

### 🚀 `scripts/bootstrap.sh`
```bash
#!/usr/bin/env bash
set -e
echo "Bootstrapping project..."
npm ci
npm run build
echo "Bootstrap complete."
```

### 🏃 `scripts/run-local.sh`
```bash
#!/usr/bin/env bash
set -e
TASK_ID=${1:-local-sample}
DESC=${2:-"implement fibonacci util with tests"}
npm run build
node dist/agents/runner.js "$TASK_ID" "$DESC"
```

---

## 🛡️ Power Mode Safety Policy (JSON)
```json
{
  "power_mode": "balanced",
  "whitelist": ["vat_audit", "auto_fill_data", "lint_and_test"],
  "blacklist": ["system_reset", "destructive_db_ops"],
  "voice_pin_required_for": ["system_reset", "deploy_production"],
  "auto_execute": true,
  "max_concurrent_selfcoder_jobs": 2,
  "selfcoder_job_limits": {
    "cpu": "1",
    "memory": "512MB",
    "timeout_seconds": 300
  }
}
```

---

## 🗣️ Deep Links & Voice Commands (Dr. De / Janko)

### 🔗 Deep Link Schemas
- **iOS Universal Link**:  
  `https://quantix.app/continue?task_id=123&checkpoint=ckptA&token=REDACTED`
- **Android Intent Link**:  
  `intent://continue?task_id=123&checkpoint=ckptA#Intent;scheme=quantix;package=com.quantix.app;end`

### 🎙️ Voice Intent Utterances
* **Resume pending task**:
  - **Malayalam**: "ജാങ്കോ, എന്റെ pending task തുടക്കം ചെയ്യൂ"
  - **English**: "Janko, continue my pending task"
* **Run VAT audit**:
  - **Malayalam**: "ജാങ്കോ, VAT audit ഓടിക്കൂ"
  - **English**: "Janko, run the VAT audit"
* **Enable Power Mode**:
  - **Malayalam**: "ജാങ്കോ, Power Mode enable ചെയ്യൂ"
  - **English**: "Janko, enable Power Mode"

---

## 🗃️ Task JSON Schema
```json
{
  "id": "string",
  "title": "string",
  "details": "string",
  "priority": "low|medium|high",
  "due_time": "ISO8601 string or null",
  "retry_policy": {
    "max_retries": 3,
    "backoff_seconds": 30
  },
  "last_state": "IDLE|RUNNING|COMPLETED|FAILED",
  "checkpoint": {
    "id": "string",
    "data": "base64 or json"
  },
  "assigned_agent": "string or null",
  "audit_log": [
    {
      "ts": "ISO8601",
      "event": "string",
      "meta": {}
    }
  ]
}
```

---

## 🏛️ Attributions & Attributions Release Blurb
- **Commit Message**: `feat(core): enable AI Power Mode Chamber, SelfCoder sandbox, orchestrator heartbeat`
- **README Title**: `EmpireOS Quantix AI Core — Holographic control platform with AI Power Mode, SelfCoder sandbox, and resilient orchestrator.`
- **Release Note**: `v1.0.0 — Added Neon Chamber visualizer, Autonomous SelfCoder sandbox, SuperCore orchestrator with heartbeat monitoring and task checkpointing.`
- **Credit Line**: `Core features developed by Team Quantix; voice persona 'Janko' created in‑house. Third‑party libraries and models credited in LICENSE and ATTRIBUTIONS.`
- **License**: `Licensed under MIT; third-party components may have separate licenses. See LICENSE for details.`
- **Tax Rates Disclaimer**: `Please verify tax rates with a certified accountant as laws may change. // നികുതി നിരക്കുകൾ അംഗീകൃത അക്കൗണ്ടന്റുമായി പരിശോധിച്ച് ഉറപ്പുവരുത്തുക.`
- **Attributions (Attributions.md)**:
  - *UI Assets*: Team Quantix / licensed assets
  - *AI Models*: listed in ATTRIBUTIONS.md
  - *Third-party libraries*: see `package.json` and `LICENSE`

---

## 📦 Run Commands (Copy-Paste)
```bash
# Clean Install
npm install

# Compile TypeScript
npm run build

# Start Core Service
npm start

# Type Check Verification
tsc --noEmit
```

### 🐳 Docker Verification Commands
```bash
docker build -t quantix-core .
docker run --env-file .env -p 8080:8080 quantix-core
```
