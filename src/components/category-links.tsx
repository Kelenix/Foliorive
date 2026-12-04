import Link from "next/link";
import { getActiveCategories } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Catégories qui ont des ebooks publiés : liens internes vers leurs pages, utiles à Google. */
export async function CategoryLinks({ current, className }: { current?: string; className?: string }) {
  const categories = await getActiveCategories();
  if (categories.length === 0) return null;
  return (
    <nav aria-label="Catégories" className={className}>
      <ul className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link
              href={`/categories/${category.slug}`}
              aria-current={category.slug === current ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ring-1 ring-encre/10 transition duration-200 hover:ring-vert motion-safe:hover:-translate-y-0.5",
                category.slug === current ? "bg-vert text-ivoire ring-vert" : "bg-papier",
              )}
            >
              {category.name}
              <span className={category.slug === current ? "text-ivoire/70" : "text-muted-foreground"}>{category.ebookCount}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
