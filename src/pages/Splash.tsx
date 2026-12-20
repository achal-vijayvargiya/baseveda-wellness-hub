import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";

const Splash = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/login");
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background overflow-hidden">
      <BrandLogo className="w-[min(78vw,280px)] aahaar-splash-logo" />
    </div>
  );
};

export default Splash;
