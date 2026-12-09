#!/usr/bin/env bash
set -euo pipefail

# Clears past 'missed' appointments and open 'Missed Appointment Recovery' tasks
# so the Follow-up -> Missed Visits section starts clean from today.

if [ -f .env ]; then
  DB_ROOT_PASS=$(grep -E '^DB_ROOT_PASSWORD=' .env | cut -d '=' -f2- | tr -d '"' | tr -d "'" || true)
  DB_NAME=$(grep -E '^DB_NAME=' .env | cut -d '=' -f2- | tr -d '"' | tr -d "'" || true)
fi

DB_ROOT_PASS="${DB_ROOT_PASS:-5@mads3LewenT%%}"
DB_NAME="${DB_NAME:-hospital_crm}"

SQL="
UPDATE appointments
SET status = 'cancelled', updated_at = NOW(3)
WHERE status = 'missed';

UPDATE tasks
SET status = 'cancelled', updated_at = NOW(3)
WHERE status = 'open'
  AND (cadence_key = 'appointment.post_visit' OR title LIKE 'Missed Appointment Recovery:%');

SELECT ROW_COUNT() AS updated_rows;
"

echo "==> Clearing past missed visits in '${DB_NAME}'..."
if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "hospital_crm_mysql"; then
  docker exec -i hospital_crm_mysql mysql -u root -p"${DB_ROOT_PASS}" "${DB_NAME}" <<< "${SQL}"
else
  mysql -u "${DB_USER:-root}" -p"${DB_ROOT_PASS}" "${DB_NAME}" <<< "${SQL}"
fi

echo "==> Done. Missed Visits section in Follow-up is now empty."

