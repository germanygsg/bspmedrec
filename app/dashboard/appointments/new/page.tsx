import { AppointmentForm } from "@/components/appointments/appointment-form";
import { getPatients } from "@/app/actions/patients";
import { getTreatments } from "@/app/actions/treatments";
import { getOperators } from "@/app/actions/operators";

// Force dynamic rendering since this page requires authentication
export const dynamic = 'force-dynamic';

export default async function NewAppointmentPage() {
  const [patientsResult, treatmentsResult, operatorsResult] = await Promise.all([
    getPatients(),
    getTreatments(),
    getOperators(),
  ]);

  const patients = patientsResult.data || [];
  const treatments = treatmentsResult.data || [];
  const operators = operatorsResult.data || [];

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="max-w-3xl">
        <AppointmentForm patients={patients} treatments={treatments} operators={operators} />
      </div>
    </div>
  );
}
