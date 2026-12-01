import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-3xl">Cette page n&apos;est pas accessible.</h1>
      <p className="mt-3 text-muted-foreground">
        L&apos;administration est réservée aux vendeurs et à l&apos;administrateur de Foliorive.
      </p>
      <Link href="/" className={buttonVariants({ className: "mt-8" })}>
        Revenir à la boutique
      </Link>
    </div>
  );
}
