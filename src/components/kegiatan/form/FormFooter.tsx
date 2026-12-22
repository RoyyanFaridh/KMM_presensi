import { Button, ButtonGroup } from "../../common";

type FormFooterProps = {
  currentStep: number;
  mode: "add" | "edit";
  loading: boolean;
  canSubmit: boolean;
  handleClose: () => void;
  handleNext: () => void;
  goToStep: (nextStep: number) => void;
};

export default function FormFooter({
  currentStep,
  mode,
  loading,
  canSubmit,
  handleClose,
  handleNext,
  goToStep,
}: FormFooterProps) {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === 3;

  const submitLabel = mode === "add" ? "Simpan Kegiatan" : "Simpan Perubahan";

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border-green p-4">
      <ButtonGroup gap="gap-2" className="min-w-0">
        {isFirstStep ? (
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleClose}
            disabled={loading}
          >
            Batal
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="md"
            leftIcon={
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M12.5 15L7.5 10L12.5 5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            onClick={() => goToStep(currentStep - 1)}
            disabled={loading}
          >
            Kembali
          </Button>
        )}
      </ButtonGroup>

      <ButtonGroup gap="gap-2" className="shrink-0">
        {isLastStep ? (
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={loading}
            disabled={loading || !canSubmit}
          >
            {submitLabel}
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="md"
            rightIcon={
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M7.5 5L12.5 10L7.5 15"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            onClick={handleNext}
            disabled={loading}
          >
            Selanjutnya
          </Button>
        )}
      </ButtonGroup>
    </div>
  );
}
