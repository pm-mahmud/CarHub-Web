import { useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import CarForm from "../components/CarForm";

function SellCar() {
  const navigate = useNavigate();

  const submit = async (data) => {
    try {
      const res = await http.post("/cars/add", data);
      toast.success("Your car is live! 🚗");
      navigate(`/cars/${res.data.id}`);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to post car"));
    }
  };

  return (
    <div className="container-page py-8">
      <div className="mb-8 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-end">
        <div>
          <p className="eyebrow">Sell your car</p>
          <h1 className="section-title mt-1">List your car in minutes</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Clear photos and honest details sell cars faster. Buyers will contact you through
            CarHub messages.
          </p>
        </div>
        <ul className="space-y-1.5 text-sm text-slate-600">
          {["Free listing, no commission", "Up to 8 photos", "Edit or remove any time"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {t}
            </li>
          ))}
        </ul>
      </div>
      <CarForm onSubmit={submit} submitLabel="Publish listing" />
    </div>
  );
}

export default SellCar;
