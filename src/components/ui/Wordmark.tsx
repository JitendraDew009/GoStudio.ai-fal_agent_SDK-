import Image from "next/image";
export default function Wordmark() {
  return (
    <span className="wordmark">
      <Image width={48} height={48} unoptimized src="/product-studio-favicon.svg" alt="" aria-hidden="true" />
      Product Studio
    </span>
  );
}
