#!/usr/bin/env bash
set -euo pipefail

# Creates (or reuses) "Free Health Camp Thiruvallam" (2026-12-12) as the Active Camp,
# registers ONLY non-archived leads booked for 2026-12-12 (IST),
# cancels their booked appointments for 2026-12-12, and cancels their open follow-up tasks.

if [ -f .env ]; then
  DB_ROOT_PASS=$(grep -E '^DB_ROOT_PASSWORD=' .env | cut -d '=' -f2- | tr -d '"' | tr -d "'" || true)
  DB_NAME=$(grep -E '^DB_NAME=' .env | cut -d '=' -f2- | tr -d '"' | tr -d "'" || true)
fi

DB_ROOT_PASS="${DB_ROOT_PASS:-5@mads3LewenT%%}"
DB_NAME="${DB_NAME:-hospital_crm}"

SQL="
START TRANSACTION;

SET @camp_id = (
  SELECT id FROM camps
  WHERE name = 'Free Health Camp Thiruvallam' AND archived_at IS NULL
  ORDER BY id DESC
  LIMIT 1
);

SET @default_branch_id = (
  SELECT id FROM branches ORDER BY id ASC LIMIT 1
);

UPDATE camps
SET is_active = 0, updated_at = NOW(3)
WHERE is_active = 1 AND archived_at IS NULL;

INSERT INTO camps (name, camp_date, location, branch_id, is_active, created_at, updated_at)
SELECT 'Free Health Camp Thiruvallam', '2026-12-12 00:00:00', 'Thiruvallam', @default_branch_id, 1, NOW(3), NOW(3)
WHERE @camp_id IS NULL;

SET @camp_id = COALESCE(@camp_id, LAST_INSERT_ID());

UPDATE camps
SET is_active = 1, updated_at = NOW(3)
WHERE id = @camp_id;

-- 1. Register ONLY leads with booked appointments for 2026-12-12 (IST)
INSERT IGNORE INTO camp_registrations (
  camp_id,
  lead_id,
  telecaller_id,
  attendance_status,
  moved_to_followup,
  created_at,
  updated_at
)
SELECT DISTINCT
  @camp_id,
  l.id,
  l.owner_id,
  'registered',
  0,
  NOW(3),
  NOW(3)
FROM leads l
INNER JOIN appointments a
  ON a.lead_id = l.id
  AND a.status = 'booked'
  AND a.starts_at >= '2026-12-11 18:30:00'
  AND a.starts_at < '2026-12-12 18:30:00'
WHERE l.archived_at IS NULL;

SET @newly_registered = ROW_COUNT();

-- 2. Cancel booked appointments for 2026-12-12 (IST) so they move from Reception to Camp
UPDATE appointments
SET status = 'cancelled',
    updated_at = NOW(3)
WHERE status = 'booked'
  AND starts_at >= '2026-12-11 18:30:00'
  AND starts_at < '2026-12-12 18:30:00';

SET @cancelled_appointments = ROW_COUNT();

-- 3. Cancel open follow-up tasks for all leads registered in this camp
UPDATE tasks t
INNER JOIN camp_registrations cr ON cr.lead_id = t.lead_id AND cr.camp_id = @camp_id
SET t.status = 'cancelled',
    t.updated_at = NOW(3)
WHERE t.status = 'open'
  AND (t.cadence_key IS NULL OR t.cadence_key <> 'camp.followup');

SET @cancelled_followup_tasks = ROW_COUNT();

SELECT
  @camp_id AS camp_id,
  @newly_registered AS newly_registered_leads,
  @cancelled_appointments AS cancelled_tomorrow_appointments,
  @cancelled_followup_tasks AS moved_out_of_followup_tasks,
  (SELECT COUNT(*) FROM camp_registrations WHERE camp_id = @camp_id) AS total_in_camp;

COMMIT;
"

echo "==> Moving 12-12-2026 booked leads to 'Free Health Camp Thiruvallam' in '${DB_NAME}'..."
if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "hospital_crm_mysql"; then
  docker exec -i hospital_crm_mysql mysql -u root -p"${DB_ROOT_PASS}" "${DB_NAME}" <<< "${SQL}"
else
  mysql -u "${DB_USER:-root}" -p"${DB_ROOT_PASS}" "${DB_NAME}" <<< "${SQL}"
fi

echo "==> Done. All 12-12-2026 bookings have been moved to 'Free Health Camp Thiruvallam'."
