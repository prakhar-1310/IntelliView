"use client";

import { useState, useEffect } from "react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import { ExternalLinkIcon, BookOpenIcon, LibraryIcon, UserIcon, CalendarIcon } from "lucide-react";

function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [filteredResources, setFilteredResources] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  // Fetch resources from Dev.to API
  const fetchResources = async () => {
    try {
      setLoading(true);
      // Use the latest/trending articles endpoint which is more reliable
      const response = await fetch(
        "https://dev.to/api/articles?per_page=60&top=7"
      );
      const data = await response.json();
      
      console.log("API Response:", data);
      
      if (data && Array.isArray(data) && data.length > 0) {
        // Map all articles
        const codingResources = data
          .slice(0, 50)
          .map((article) => ({
            id: article.id,
            title: article.title,
            description: article.description || article.excerpt || "No description available",
            author: article.user?.name || "Unknown Author",
            authorImage: article.user?.profile_image_90,
            tags: article.tag_list || [],
            link: article.url,
            readTime: article.reading_time_minutes || 5,
            publishDate: new Date(article.published_at),
            coverImage: article.cover_image,
          }))
          .filter((resource) => resource.title && resource.link); // Only filter out incomplete data

        console.log("Mapped resources:", codingResources);
        
        if (codingResources.length > 0) {
          setResources(codingResources);
        } else {
          console.warn("No resources found after filtering", data);
        }
      } else {
        console.warn("No data from API", data);
      }
    } catch (error) {
      console.error("Error fetching resources:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  // Filter resources based on search
  useEffect(() => {
    let filtered = resources;

    // Filter by search query
    if (searchQuery.trim()) {
      const searchLower = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (resource) =>
          resource.title.toLowerCase().includes(searchLower) ||
          resource.description?.toLowerCase().includes(searchLower) ||
          resource.tags.some((tag) => tag.toLowerCase().includes(searchLower))
      );
    }

    setFilteredResources(filtered);
    setCurrentPage(1); // Reset to first page when search changes
  }, [searchQuery, resources]);

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  // Pagination logic
  const totalPages = Math.ceil(filteredResources.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedResources = filteredResources.slice(startIndex, endIndex);

  const ResourceCard = ({ resource }) => (
    <a
      href={resource.link}
      target="_blank"
      rel="noopener noreferrer"
      className="ui-card flex flex-col overflow-hidden hover:border-primary/30 hover:shadow-md transition-all"
    >
      {resource.coverImage && (
        <div className="h-40 overflow-hidden bg-black/5">
          <img
            src={resource.coverImage}
            alt={resource.title}
            className="w-full h-full object-cover transition-all"
          />
        </div>
      )}
      <div className="p-6 flex flex-col flex-1">
        <h2 className="text-lg font-normal text-primary line-clamp-2 mb-3">{resource.title}</h2>
        
        <p className="text-sm text-black/60 font-light line-clamp-2 mb-4">
          {resource.description}
        </p>

        <div className="space-y-2 text-xs text-black/60 font-light mb-4">
          <div className="flex items-center gap-2">
            <UserIcon className="size-3 text-[#451a21]" />
            <span>{resource.author}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="size-3 text-[#451a21]" />
            <span>{formatDate(resource.publishDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <BookOpenIcon className="size-3 text-[#451a21]" />
            <span>{resource.readTime} min read</span>
          </div>
        </div>

        {resource.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3 mb-4">
            {resource.tags.slice(0, 3).map((tag) => (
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
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* RESOURCES GRID */}
        {loading ? (
          <div className="flex items-center justify-center min-h-96">
            <Spinner label="Fetching resources..." />
          </div>
        ) : filteredResources.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedResources.map((resource) => (
                <ResourceCard key={resource.id} resource={resource} />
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
              onClick={() => setSearchQuery("")}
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
