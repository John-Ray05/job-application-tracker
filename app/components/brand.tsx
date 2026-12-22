import Image from "next/image";
import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="Job Tracker">
      <Image src="/Job-tracker-logo.svg" alt="" width={39} height={39} unoptimized />
      <span>Job Tracker</span>
    </Link>
  );
}

export function CircuitPattern() {
  return <div className="circuit-pattern" aria-hidden="true" />;
}
