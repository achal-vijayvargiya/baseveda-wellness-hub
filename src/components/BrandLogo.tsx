import logo from "@/assets/aahaar-logo.png";
import mark from "@/assets/aahaar-mark.png";

type BrandLogoProps = {
  variant?: "full" | "mark";
  className?: string;
};

export function BrandLogo({ variant = "full", className = "" }: BrandLogoProps) {
  const src = variant === "mark" ? mark : logo;
  return (
    <img
      src={src}
      alt="AAHAAR"
      className={`object-contain ${className}`}
    />
  );
}
