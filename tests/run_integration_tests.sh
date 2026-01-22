#!/bin/bash
set -e

API_URL="${API_URL:-http://localhost:8080/notifications/send}"

TEST_USER_ID="test-user-123"
TEST_MESSAGE="Hello from integration test!"
TEST_TYPE="email"

echo "Running integration test..."

RESPONSE=$(curl -s -X POST -H "Content-Type: application/json" \
  -d '{"user_id":"'"$TEST_USER_ID"'","message":"'"$TEST_MESSAGE"'","type":"'"$TEST_TYPE"'"}' \
  "$API_URL")

echo "API Response: $RESPONSE"

TX_ID=$(echo "$RESPONSE" | grep -oE '"transaction_id":"[^"]+"' | cut -d':' -f2 | tr -d '"')

if [[ -z "$TX_ID" ]]; then
  echo "✗ API call failed or did not return transaction_id" >&2
  exit 1
fi

echo "✓ API call success. transaction_id=$TX_ID"
echo "Waiting for worker to process message..."

ATTEMPTS=0
MAX_ATTEMPTS=12

while [ $ATTEMPTS -lt $MAX_ATTEMPTS ]; do
  if docker compose logs notification-worker | grep -q "tx=$TX_ID"; then
    echo "✓ Worker processed message tx=$TX_ID"
    exit 0
  fi
  sleep 2
  ATTEMPTS=$((ATTEMPTS+1))
done

echo "✗ Worker did not process message within expected time" >&2
exit 1
