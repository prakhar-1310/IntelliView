"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLinkIcon, BookOpenIcon, LibraryIcon, UserIcon, CalendarIcon } from "lucide-react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";

const PER_PAGE = 9;
const NONE = [];

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** This week's most popular articles on dev.to. */
async function fetchArticles() {
  const response = await fetch("https://dev.to/api/articles?per_page=50&top=7");
  if (!response.ok) throw new Error(`dev.to answered ${response.status}`);
  return response.json();
}

function ArticleCard({ article }) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="ui-card flex flex-col overflow-hidden hover:border-primary/30 hover:shadow-md transition-all"
    >
      {article.cover_image && (
        <div className="h-40 overflow-hidden bg-black/5">
          <img
            src={article.cover_image}
            alt={article.title}
            className="w-full h-full object-cover transition-all"
          />
        </div>
      )}
      <div className="p-6 flex flex-col flex-1">
        <h2 className="text-lg font-normal text-primary line-clamp-2 mb-3">{article.title}</h2>
        
        <p className="text-sm text-black/60 font-light line-clamp-2 mb-4">
          {article.description}
        </p>

        <div className="space-y-2 text-xs text-black/60 font-light mb-4">
          <div className="flex items-center gap-2">
            <UserIcon className="size-3 text-primary" />
            <span>{article.user?.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="size-3 text-primary" />
            <span>{dateFormat.format(new Date(article.published_at))}</span>
          </div>
          <div className="flex items-center gap-2">
            <BookOpenIcon className="size-3 text-primary" />
            <span>{article.reading_time_minutes} min read</span>
          </div>
        </div>

        {article.tag_list.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3 mb-4">
            {article.tag_list.slice(0, 3).map((tag) => (
              <span key={tag} className="ui-tag">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex justify-end mt-auto pt-4">
          <span className="ui-btn ui-btn-primary">
            Read More
            <ExternalLinkIcon className="size-4" />
          </span>
        </div>
      </div>
    </a>
  );
}

function ResourcesPage() {
  const { data: articles = NONE, isPending } = useQuery({ queryKey: ["articles"], queryFn: fetchArticles });
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const search = (text) => {
    setSearchQuery(text);
    setCurrentPage(1);
  };

  const wanted = searchQuery.trim().toLowerCase();
  const filtered = articles.filter(({ title, description, tag_list }) =>
    [title, description, ...tag_list].some((text) => text?.toLowerCase().includes(wanted))
  );
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const visible = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return (
    <PageLayout
      icon={<LibraryIcon className="size-6" />}
      title="Coding Resources"
      subtitle="Free tutorials, articles and learning materials to level up your coding skills"
    >
        {/* SEARCH SECTION */}
        <div className="ui-card mb-8 p-6">
          <label className="ui-label mb-2">
            Search Resources
          </label>
          <input
            type="text"
            placeholder="Search by title, topic, or tag..."
            className="ui-input"
            value={searchQuery}
            onChange={(e) => search(e.target.value)}
          />
        </div>

        {/* RESOURCES GRID */}
        {isPending ? (
          <div className="flex items-center justify-center min-h-96">
            <Spinner label="Fetching resources..." />
          </div>
        ) : filtered.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex flex-wrap justify-center items-center gap-2 mt-8">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="ui-btn ui-btn-outline px-4 py-2"
                >
                  Previous
                </button>

                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`ui-btn px-3 py-2 ${
                        currentPage === page 
                          ? "ui-btn-primary"
                          : "ui-btn-outline"
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ui-btn ui-btn-outline px-4 py-2"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="ui-card p-8 text-center">
            <p className="text-black/50 font-light mb-4">
              No resources found. Try adjusting your search query.
            </p>
            <button
              onClick={() => search("")}
              className="ui-btn ui-btn-primary"
            >
              Clear Search
            </button>
          </div>
        )}
    </PageLayout>
  );
}

export default ResourcesPage;
