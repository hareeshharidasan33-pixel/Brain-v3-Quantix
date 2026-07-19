#!/usr/bin/env bash
set -euo pipefail

AUTH_URL=${AUTH_URL:-http://auth:4000}
DEEPLINK_URL=${DEEPLINK_URL:-http://deeplink:3000}
ORCH_AUDIT_LOG=${ORCH_AUDIT_LOG:-/var/log/quantix-audit.log}
KUBE_NS=${KUBE_NS:-staging}

echo "Smoke test: auth -> token -> resume -> audit check"

# 1. authorize (capture redirect URL)
REDIR=$(curl -s -G "${AUTH_URL}/oauth/authorize" \
  --data-urlencode "client_id=demo" \
  --data-urlencode "redirect_uri=http://localhost/cb" \
  --data-urlencode "code_challenge=TEST_CHALLENGE" \
  --data-urlencode "state=smokestate" -L -o /dev/null -w "%{url_effective}" || true)

CODE=$(echo "${REDIR}" | sed -n 's/.*code=\([^&]*\).*/\1/p' || true)
if [ -z "${CODE}" ]; then
  echo "FAIL: authorize step returned no code"
  exit 1
fi
echo "OK: Got code ${CODE}"

# 2. token exchange
ACCESS=$(curl -s -X POST "${AUTH_URL}/oauth/token" \
  -H "Content-Type: application/json" \
  -d "{\"grant_type\":\"authorization_code\",\"code\":\"${CODE}\",\"code_verifier\":\"TEST_VERIFIER\",\"client_id\":\"demo\"}" | jq -r .access_token || true)

if [ -z "${ACCESS}" ] || [ "${ACCESS}" == "null" ]; then
  echo "FAIL: token exchange failed"
  exit 1
fi
echo "OK: Got access token"

# 3. resume call
RES=$(curl -s -X POST "${DEEPLINK_URL}/resume" \
  -H "Content-Type: application/json" \
  -d "{\"task_id\":\"smoke-task\",\"checkpoint\":\"smoke-cp\",\"token\":\"${ACCESS}\"}" || true)
echo "Resume response: ${RES}"

# 4. audit log check (best-effort; requires kubectl access)
if command -v kubectl >/dev/null 2>&1; then
  POD=$(kubectl -n "${KUBE_NS}" get pods -l app=orchestrator -o jsonpath='{.items[0].metadata.name}' 2>/dev/null || true)
  if [ -n "${POD}" ]; then
    if kubectl -n "${KUBE_NS}" exec "${POD}" -- sh -c "tail -n 200 ${ORCH_AUDIT_LOG}" 2>/dev/null | grep -q "resume_attempt"; then
      echo "OK: Audit log shows resume_attempt"
      exit 0
    else
      echo "FAIL: Audit log missing resume_attempt"
      exit 1
    fi
  else
    echo "WARN: No orchestrator pod found for audit check; skipping audit verification"
    exit 0
  fi
else
  echo "WARN: kubectl not available; skipping audit verification"
  exit 0
fi
