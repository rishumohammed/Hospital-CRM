export interface TelecallerCheckInPayload {
  telecallerId?: number | null;
  patientName: string;
  doctorName?: string | null;
  caseId?: number | null;
  leadId?: number | null;
}

/**
 * Persists an unread 'checkin_celebration' notification for the lead's telecaller
 * so they see the celebration blast immediately (if online) or on their next login.
 */
export async function notifyTelecallerCheckIn(
  tx: any,
  payload: TelecallerCheckInPayload
) {
  if (!payload.telecallerId) return;

  const cleanName = (payload.patientName || 'Patient').trim();
  const cleanDoc = payload.doctorName ? payload.doctorName.replace(/^Dr\.?\s*/i, '').trim() : '';
  const body = cleanDoc
    ? `Checked in for Dr. ${cleanDoc}`
    : 'Patient arrived and checked in at the hospital';
  const link = payload.caseId
    ? `/cases/${payload.caseId}`
    : payload.leadId
    ? `/leads/${payload.leadId}`
    : '/reception';

  await tx.notification.create({
    data: {
      userId: payload.telecallerId,
      type: 'checkin_celebration',
      title: cleanName,
      body,
      link,
    },
  });
}

