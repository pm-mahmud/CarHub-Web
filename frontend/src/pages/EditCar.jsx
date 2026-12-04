import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import CarForm from "../components/CarForm";
import { Spinner } from "../components/ui";

// User nijer gari edit kore.
function EditCar() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [car, setCar] = useState(null);

  useEffect(() => {
    http
      .get(`/cars/${id}`)
      .then((res) => {
        if (res.data.user_id !== user.id) {
          toast.error("You can only edit your own listings");
          navigate("/account", { replace: true });
        } else if (res.data.sold) {
          toast.error("A sold car cannot be edited");
          navigate("/account", { replace: true });
        } else setCar(res.data);
      })
      .catch((err) => {
        toast.error(errorMessage(err, "Car not found"));
        navigate("/account", { replace: true });
      });
  }, [id, user.id, navigate]);

  const submit = async (data) => {
    try {
      await http.put(`/cars/${id}`, data);
      toast.success("Listing updated");
      navigate(`/cars/${id}`);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update"));
    }
  };

  if (!car) return <Spinner className="min-h-[60vh]" />;

  return (
    <div className="container-page py-8">
      <Link to="/account" className="btn btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> My account
      </Link>
      <h1 className="section-title mb-8">Edit: {car.name}</h1>
      <CarForm initial={car} onSubmit={submit} submitLabel="Save changes" />
    </div>
  );
}

export default EditCar;
