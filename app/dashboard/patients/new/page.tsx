import { PatientForm } from "@/components/patients/patient-form";

// Force dynamic rendering since this page requires authentication
export const dynamic = 'force-dynamic';

export default function NewPatientPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="max-w-2xl">
        <PatientForm mode="create" />
      </div>
    </div>
  );
}
