import { ProductGrid } from "@/components/product-grid";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-4">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Category</h1>
        <ProductGrid initialCategorySlug={slug} />
      </section>
    </main>
  );
}
