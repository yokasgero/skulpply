"use client";

interface MorphingPinwheelLoaderProps {
  codeLength?: number;
  primaryColor: string;
  collapsing?: boolean;
}

export default function MorphingPinwheelLoader({
  codeLength = 6,
  primaryColor,
  collapsing = false,
}: MorphingPinwheelLoaderProps) {
  const petals = Array.from({ length: codeLength }, (_, i) => i);

  return (
    <div
      className="relative mx-auto my-6 flex h-36 w-36 items-center justify-center"
      role="status"
      aria-label="Checking your code"
    >
      <div
        className="relative h-full w-full"
        style={{
          animation: "pinwheel-spin 1.6s linear infinite",
        }}
      >
        {petals.map((i) => {
          const angle = (360 / codeLength) * i;
          return (
            <span
              key={i}
              style={{
                backgroundColor: primaryColor,
                transform: collapsing
                  ? `rotate(${angle}deg) translateY(0px) scale(0.4)`
                  : `rotate(${angle}deg) translateY(-34px) scale(1)`,
                opacity: collapsing ? 0 : 0.95,
                transition:
                  "transform 420ms cubic-bezier(0.22, 1.28, 0.36, 1), opacity 320ms ease",
                boxShadow: `0 6px 18px ${primaryColor}55`,
              }}
              className="absolute left-1/2 top-1/2 -ml-2.5 -mt-5 h-10 w-5 rounded-full"
            />
          );
        })}
      </div>
    </div>
  );
}
