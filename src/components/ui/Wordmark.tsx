import Image from "next/image";
export default function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark">
      <Image
        width={48}
        height={48}
        unoptimized
        src="/product-studio-favicon.svg"
        alt={compact ? "Product Studio" : ""}
      />
      {!compact && "Product Studio"}
    </span>
  );
}
