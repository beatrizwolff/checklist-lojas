import Image from 'next/image';

export default function Logo({ height = 40 }: { height?: number }) {
  return (
    <Image
      src="/logo-cyclone.png"
      alt="Cyclone"
      width={height * 3.4}
      height={height}
      priority
      style={{ height, width: 'auto' }}
    />
  );
}
