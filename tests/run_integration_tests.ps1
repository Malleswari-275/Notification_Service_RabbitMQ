$API_URL = "http://localhost:8080/notifications/send"

Write-Host "Running integration test..."

$body = '{"user_id":"test-user-123","message":"Hello from integration test!","type":"email"}'

$response = Invoke-RestMethod -Uri $API_URL -Method POST -ContentType "application/json" -Body $body

if ($null -eq $response.transaction_id) {
  Write-Host "No transaction_id returned"
  exit 1
}

$TX_ID = $response.transaction_id
Write-Host "API success. tx=$TX_ID"

$attempt = 0
$max = 20

while ($attempt -lt $max) {
  $logs = (docker compose logs notification-worker | Out-String)

  if ($logs -match $TX_ID) {
    Write-Host "Worker processed tx=$TX_ID"
    exit 0
  }

  Start-Sleep -Seconds 2
  $attempt++
}

Write-Host "Worker did not process in time"
exit 1
