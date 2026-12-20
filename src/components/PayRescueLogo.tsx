interface PayRescueLogoProps {
  size?: number;
}

export function PayRescueLogo({ size = 32 }: PayRescueLogoProps) {
  return (
    <span className="inline-flex shrink-0 items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/payrescue-light.webp"
        alt="PayRescue"
        width={size}
        height={size}
        className="block dark:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logos/payrescue-dark.webp"
        alt="PayRescue"
        width={size}
        height={size}
        className="hidden dark:block"
      />
    </span>
  );
}
