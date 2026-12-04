import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../../api";
import CarForm from "../../components/CarForm";
import { Spinner } from "../../components/ui";
import { PageHeader } from "./AdminLayout";

// Admin: notun gari add (/admin/cars/new) ba je kono gari edit (/admin/cars/:id/edit).
function AdminCarEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [car, setCar] = useState(id ? null : false);

  useEffect(() => {
    if (!id) return;
    http
      .get(`/admin/cars/${id}`)
      .then((r) => setCar(r.data))
      .catch((err) => {
        toast.error(errorMessage(err, "Car not found"));
        navigate("/admin/cars", { replace: true });
      });
  }, [id, navigate]);

  const submit = async (data) => {
    try {
      if (id) {
        await http.put(`/admin/cars/${id}`, data);
        toast.success("Car updated");
      } else {
        await http.post("/admin/cars", data);
        toast.success("Car added");
      }
      navigate("/admin/cars");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save"));
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${car.name}" permanently?`)) return;
    try {
      await http.delete(`/admin/cars/${id}`);
      toast.success("Car deleted");
      navigate("/admin/cars");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete"));
    }
  };

  if (car === null) return <Spinner />;

  return (
    <>
      <Link to="/admin/cars" className="btn btn-ghost -ml-3 mb-2">
        <ArrowLeft className="h-4 w-4" /> All cars
      </Link>
      <PageHeader
        title={car ? `Edit: ${car.name}` : "Add a new car"}
        subtitle={car ? `Listed by ${car.username}` : "The car will be listed under your admin account."}
        action={car && (
          <button onClick={remove} className="btn border border-red-200 bg-white text-red-600 hover:bg-red-50">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        )}
      />
      <CarForm key={car?.id || "new"} initial={car || null} onSubmit={submit} admin submitLabel={car ? "Save changes" : "Add car"} />
    </>
  );
}

export default AdminCarEditor;
