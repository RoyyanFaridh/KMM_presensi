import { IconButton } from "./IconButton";
import { Button } from "./Button";
import { QRCodeIcon } from "./icons";

export interface ScanButtonProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  large?: boolean;
  className?: string;
}

export function ScanButton({
  label,
  disabled = false,
  onClick,
  large = false,
  className = "",
}: ScanButtonProps) {
  if (large) {
    return (
      <Button
        type="button"
        variant="primary"
        size="md"
        disabled={disabled}
        onClick={onClick}
        leftIcon={<QRCodeIcon className="h-4 w-4" />}
        className={`w-full ${className}`}
      >
        {label === "Scan QR" ? "Scan QR" : label}
      </Button>
    );
  }

  return (
    <IconButton
      type="button"
      label={label}
      variant="primary"
      size="sm"
      bordered
      disabled={disabled}
      onClick={onClick}
      className={className}
    >
      <QRCodeIcon className="h-4 w-4" />
    </IconButton>
  );
}

export default ScanButton;
