import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import CategoryCard from './CategoryCard';

export default function SportsCategories({
  categories,
  selectedCategory,
  onSelectCategory,
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
            Browse by Discipline
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Sports Categories
          </h2>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-400 transition hover:text-orange-300 sm:text-sm"
        >
          <span>View All Sports</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Horizontal Scroll on Mobile, Clean Grid on Tablet & Desktop */}
      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:grid-cols-6">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            isActive={selectedCategory === category.id}
            onClick={onSelectCategory}
          />
        ))}
      </div>
    </section>
  );
}
