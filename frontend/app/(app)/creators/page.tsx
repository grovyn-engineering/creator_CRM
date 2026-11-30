"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { api, type CreatorSummary, type CreatorListResponse } from "@/lib/api";
import {
  Search,
  Filter,
  MapPin,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Instagram,
  Youtube,
  Globe,
  SlidersHorizontal,
} from "lucide-react";

const CATEGORIES = [
  "All",
  "Photography",
  "Videography",
  "Food",
  "Travel",
  "Film",
  "Fashion",
  "Lifestyle",
  "Music",
  "Art",
  "Education",
  "Technology",
  "Fitness",
  "Culture",
];

const CITIES = [
  "All Cities",
  "Raipur",
  "Bilaspur",
  "Durg",
  "Bhilai",
  "Bastar / Jagdalpur",
  "Korba",
  "Rajnandgaon",
  "Raigarh",
];

function CreatorDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("query") || searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || searchParams.get("cat") || "All"
  );
  const [selectedCity, setSelectedCity] = useState(searchParams.get("city") || "All Cities");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<CreatorListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const fetchCreators = (cat = selectedCategory, city = selectedCity, q = query, p = page) => {
    setLoading(true);
    const categoryParam = cat !== "All" ? cat : undefined;
    const cityParam = city !== "All Cities" ? city : undefined;

    api.creators
      .list({
        category: categoryParam,
        city: cityParam,
        query: q || undefined,
        page: p,
        limit: 12,
      })
      .then((res) => {
        setData(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCreators();
  }, [selectedCategory, selectedCity, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCreators(selectedCategory, selectedCity, query, 1);
  };

  return (
    <div className="min-h-screen bg-sand-50 text-ink-900 flex flex-col justify-between">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-sand-50/90 border-b border-sand-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo subtitle="Directory" />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-ink-600 hover:text-ink-950 font-medium">Home</Link>
            <Link href="/for-brands" className="text-ink-600 hover:text-ink-950 font-medium">For Brands</Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 rounded-lg"
            >
              Join Directory
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Content ────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        {/* Title & Intro */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink-950 tracking-tight">
            Discover Creators
          </h1>
          <p className="mt-2 text-sm text-ink-600 max-w-2xl">
            Browse verified regional creators across Chhattisgarh and Central India. Filter by category, location, and creative format.
          </p>
        </div>

        {/* ── Search & Filter Bar ─────────────────────────────── */}
        <div className="bg-white p-4 rounded-2xl border border-sand-200 shadow-xs mb-8 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by creator name, niche, bio, or city…"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-emerald-600 bg-sand-50/50"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-ink-900 hover:bg-ink-800 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-sand-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink-500 uppercase tracking-wider mr-2">
              <SlidersHorizontal className="size-3.5" /> Filters:
            </div>

            {/* City Filter */}
            <select
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setPage(1);
              }}
              className="text-xs font-medium bg-sand-100 border border-sand-200 rounded-lg px-3 py-1.5 text-ink-800 focus:outline-emerald-600"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5 overflow-x-auto py-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  type="button"
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-emerald-700 text-white font-semibold"
                      : "bg-sand-100 hover:bg-sand-200 text-ink-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Results Count ───────────────────────────────────── */}
        <div className="flex items-center justify-between text-xs font-medium text-ink-500 mb-6">
          <span>Showing {data?.creators.length || 0} of {data?.total || 0} approved creators</span>
          {selectedCategory !== "All" && (
            <button
              onClick={() => {
                setSelectedCategory("All");
                setSelectedCity("All Cities");
                setQuery("");
              }}
              className="text-emerald-700 hover:underline font-semibold"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* ── Creator Cards Grid ──────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-sand-100 animate-pulse border border-sand-200" />
            ))}
          </div>
        ) : data && data.creators.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {data.creators.map((c) => (
              <Link
                key={c.id}
                href={`/creators/${c.slug}`}
                className="group bg-white rounded-2xl border border-sand-200 overflow-hidden hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-4/3 bg-sand-200 relative overflow-hidden">
                    {c.profilePhoto ? (
                      <img
                        src={c.profilePhoto}
                        alt={c.fullName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-ink-400 text-2xl">
                        {c.fullName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    {c.isVerified && (
                      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-xs text-[11px] font-semibold text-emerald-800 shadow-xs">
                        <CheckCircle2 className="size-3 fill-emerald-600 text-white" /> Verified
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                      <span>{c.primaryCategory}</span>
                      <span>•</span>
                      <span>{c.city}</span>
                    </div>

                    <h3 className="text-base font-bold text-ink-950 mt-1 group-hover:text-emerald-800 transition-colors">
                      {c.displayName || c.fullName}
                    </h3>

                    {c.bio && (
                      <p className="mt-2 text-xs text-ink-600 line-clamp-2 leading-relaxed">
                        {c.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <div className="pt-3 border-t border-sand-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
                    <span className="text-ink-500 font-normal">{c.experienceLevel || "Active"}</span>
                    <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      View Profile <ChevronRight className="size-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 px-4 rounded-3xl bg-white border border-sand-200">
            <Filter className="size-10 text-ink-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-ink-900">No creators found matching these filters</h3>
            <p className="text-xs text-ink-500 mt-1 max-w-sm mx-auto">
              Try adjusting your search terms, removing city restrictions, or clearing the category filter.
            </p>
            <button
              onClick={() => {
                setSelectedCategory("All");
                setSelectedCity("All Cities");
                setQuery("");
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-sand-100 hover:bg-sand-200 text-xs font-semibold text-ink-800"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* ── Pagination ──────────────────────────────────────── */}
        {data && data.totalPages > 1 && (
          <div className="mt-12 flex justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-4 py-2 rounded-lg border border-sand-200 bg-white text-xs font-semibold text-ink-700 hover:bg-sand-50 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-xs font-medium text-ink-600">
              Page {page} of {data.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              disabled={page >= data.totalPages}
              className="px-4 py-2 rounded-lg border border-sand-200 bg-white text-xs font-semibold text-ink-700 hover:bg-sand-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="border-t border-sand-200 bg-white py-6 text-xs text-ink-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Grovyn Creator Network • Chhattisgarh</span>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-ink-900">Home</Link>
            <Link href="/onboarding" className="hover:text-ink-900">Join as Creator</Link>
            <Link href="/privacy" className="hover:text-ink-900">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function CreatorDirectoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-sand-50 flex items-center justify-center text-xs text-ink-500">Loading directory…</div>}>
      <CreatorDirectoryContent />
    </Suspense>
  );
}
