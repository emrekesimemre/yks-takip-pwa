import Image from "next/image";
type BrandIconProps = {
  size: number;
  className?: string;
};

export function BrandIconMark({ size, className }: Readonly<BrandIconProps>) {
  return (
    <Image unoptimized
      src="/icons/brand.png"
      alt=""
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
