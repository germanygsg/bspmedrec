import { TreatmentForm } from "@/components/treatments/treatment-form";

// Force dynamic rendering since this page requires authentication
export const dynamic = 'force-dynamic';

export default function NewTreatmentPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="max-w-2xl">
        <TreatmentForm />
      </div>
    </div>
  );
}
