/**
 * Patient name for history records (appointments, invoices, payments, prescriptions, credit notes).
 * Soft-deleted patients keep their name and get a muted "Deleted" tag; a patient whose record
 * no longer exists at all (null) renders as "Deleted patient".
 *
 * Props:
 *   patient       { name, deletedAt? } | null
 *   fallbackName  optional denormalised name (e.g. invoice.patientName) used when patient is missing
 */
export default function PatientName({ patient, fallbackName }) {
  const name = patient?.name || fallbackName;
  if (!name) {
    return <span className="italic text-neutral-400">Deleted patient</span>;
  }
  return (
    <>
      {name}
      {patient?.deletedAt && (
        <span
          title="This patient has been deleted; the record is kept for history"
          className="ml-1.5 inline-block align-middle rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium leading-none text-neutral-500"
        >
          Deleted
        </span>
      )}
    </>
  );
}
