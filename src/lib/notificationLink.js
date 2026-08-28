/**
 * Where a patient notification should take you when clicked.
 *
 * Resolution is metadata-first, type-second. Several creators record a precise
 * entity id under a coarse type — a new prescription, for example, is stored as
 * type `appointment` with `metadata.prescriptionId` — so keying off the type
 * alone lands the patient on the wrong page. The type is only a fallback for
 * notifications that carry no id.
 *
 * Target pages read the query param (`?appointment=`, `?invoice=`, `?scan=`,
 * `?prescription=`) and highlight the matching row — see useDeepLinkTarget().
 */
export function resolvePatientNotificationLink(n) {
  const d = n?.metadata || n?.data || {};

  // ─── Live sessions first: time-sensitive, and the id is the whole point ───
  // /patient/video/:id resolves either a VideoSession id or an appointment id.
  if (d.sessionId || d.videoSessionId) {
    return `/patient/video/${d.videoSessionId || d.sessionId}`;
  }
  if (n?.type === 'emergency') return '/patient/emergency';
  if (n?.type === 'video_call') {
    return d.appointmentId ? `/patient/video/${d.appointmentId}` : '/patient/appointments';
  }

  // ─── Specific entities ───
  // Dental scans have no per-scan view in the patient portal yet — they surface
  // as attachments on treatment records — so the tab is as deep as we can go.
  if (d.scanId) return '/patient/health?tab=records';
  if (d.prescriptionId) return `/patient/health?tab=prescriptions&prescription=${d.prescriptionId}`;
  if (d.invoiceId) return `/patient/payments?invoice=${d.invoiceId}`;
  if (d.appointmentId) return `/patient/appointments?appointment=${d.appointmentId}`;

  // ─── Type fallback for notifications with no entity id ───
  switch (n?.type) {
    case 'appointment':
    case 'reminder':    return '/patient/appointments';
    case 'prescription':return '/patient/health?tab=prescriptions';
    case 'payment':     return '/patient/payments';
    case 'dental_scan': return '/patient/health?tab=records';
    case 'chat_message':return '/patient/appointments';
    default:            return null;
  }
}

export default resolvePatientNotificationLink;
