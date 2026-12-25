"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import PageLayout from "../components/PageLayout";

import { PROBLEMS } from "../data/problems";
import { BookOpenIcon, ChevronRightIcon, EditIcon, PlusIcon, TrashIcon } from "lucide-react";
import { getDifficultyBadgeClass } from "../lib/utils";
import { useUser } from "@clerk/nextjs";
import { isAdmin } from "../lib/admin";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { problemApi } from "../api/problems";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";


function ProblemsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [allProblems, setAllProblems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const queryClient = useQueryClient();
  
  // Fetch problems from database
  const { data: dbProblems } = useQuery({
    queryKey: ["problems"],
    queryFn: problemApi.getProblems,
  });
  
  // Delete problem mutation
  const deleteMutation = useMutation({
    mutationFn: problemApi.deleteProblem,
    onSuccess: () => {
      toast.success("Problem deleted successfully!");
      queryClient.invalidateQueries(["problems"]);
    },
    onError: () => {
      toast.error("Failed to delete problem");
    },
  });
  
  // Combine static problems with database problems
  useEffect(() => {
    const staticProblems = Object.values(PROBLEMS);
    const dynamicProblems = dbProblems?.problems || [];
    const combined = [...staticProblems, ...dynamicProblems];
    
    // Add sequence number but keep original ID
    const problemsWithSequence = combined.map((problem, index) => ({
      ...problem,
      sequenceNumber: index + 1,
    }));
    
    setAllProblems(problemsWithSequence);
  }, [dbProblems]);
  
  const problems = allProblems;
  
  const handleEdit = (problem) => {
    if (problem._id) {
      router.push(`/add-problem?edit=${problem._id}`);
    }
  };

  const handleDelete = (problem) => {
    if (problem._id && confirm(`Are you sure you want to delete "${problem.title}"?`)) {
      deleteMutation.mutate(problem._id);
    }
  };

  // Filter problems based on search query and difficulty
  const filteredProblems = allProblems.filter((problem) => {
    const searchLower = searchQuery.toLowerCase().trim();
    
    // If search is empty, return true for search part
    if (!searchLower) {
      const matchesDifficulty = 
        selectedDifficulty === "all" || problem.difficulty === selectedDifficulty;
      return matchesDifficulty;
    }
    
    const matchesSearch = 
      (problem.title && problem.title.toLowerCase().includes(searchLower)) ||
      (problem.category && problem.category.toLowerCase().includes(searchLower)) ||
      (problem.description?.text && problem.description.text.toLowerCase().includes(searchLower));
    
    const matchesDifficulty = 
      selectedDifficulty === "all" || problem.difficulty === selectedDifficulty;
    
    return matchesSearch && matchesDifficulty;
  });

  // Calculate stats for filtered problems
  const filteredEasyCount = filteredProblems.filter((p) => p.difficulty === "Easy").length;
  const filteredMediumCount = filteredProblems.filter((p) => p.difficulty === "Medium").length;
  const filteredHardCount = filteredProblems.filter((p) => p.difficulty === "Hard").length;

  return (
    <PageLayout
      icon={<BookOpenIcon className="size-6" />}
      title="Practice Problems"
      subtitle="Sharpen your coding skills with these curated problems"
      actions={
        isAdmin(user) && (
          <Link href="/add-problem" className="ui-btn ui-btn-primary">
            <PlusIcon className="size-4" />
            Add Problem
          </Link>
        )
      }
    >
        {/* SEARCH AND FILTER SECTION */}
        <div className="ui-card mb-8 space-y-4 p-6">
          {/* Search Bar */}
          <div>
            <label className="ui-label mb-2">
              Search Problems
            </label>
            <input
              type="text"
              placeholder="Search by title, category, or description..."
              className="ui-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Difficulty Filter */}
          <div>
            <label className="ui-label mb-2">
              Filter by Difficulty
            </label>
            <div className="flex flex-wrap gap-2">
              {["all", "Easy", "Medium", "Hard"].map((difficulty) => (
                <button
                  key={difficulty}
                  onClick={() => setSelectedDifficulty(difficulty)}
                  className={`ui-btn px-4 py-2 ${
                    selectedDifficulty === difficulty ? "ui-btn-primary" : "ui-btn-outline"
                  }`}
                >
                  {difficulty}
                </button>
              ))}
            </div>
          </div>
        </div>


        {/* PROBLEMS LIST */}
        <div className="space-y-4">
          {filteredProblems.length > 0 ? (
            filteredProblems.map((problem) => (
            <Link
              key={problem.id}
              href={`/problem/${problem.id}`}
              className="ui-card block p-6 hover:border-primary/30 hover:shadow-md transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* LEFT SIDE */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="size-12 min-w-[3rem] shrink-0 rounded-lg bg-[#451a21]/10 flex items-center justify-center font-bold text-lg text-[#451a21]">
                      #{problem.sequenceNumber}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h2 className="text-xl font-normal text-primary">{problem.title}</h2>
                        <span className={`px-2 py-1 text-[10px] font-bold tracking-wider uppercase rounded ${getDifficultyBadgeClass(problem.difficulty)}`}>
                          {problem.difficulty}
</span>
                      </div>
                      <span className="ui-tag">{problem.category}</span>
                    </div>
                  </div>
                  <p className="text-black/70 font-light line-clamp-2">{problem.description.text}</p>
                </div>
                {/* RIGHT SIDE */}
                <div className="flex items-center gap-2">
                  {isAdmin(user) && (
                    <>
                      <button 
                        className="p-2 hover:bg-black/5 rounded transition-all"
                        onClick={(e) => {
                          e.preventDefault();
                          handleEdit(problem);
                        }}
                        disabled={!problem._id}
                        title={!problem._id ? "Cannot edit static problems" : "Edit problem"}
                      >
                        <EditIcon className="size-4 text-[#451a21]" />
                      </button>
                      <button 
                        className="p-2 hover:bg-black/5 rounded transition-all"
                        onClick={(e) => {
                          e.preventDefault();
                          handleDelete(problem);
                        }}
                        disabled={!problem._id || deleteMutation.isPending}
                        title={!problem._id ? "Cannot delete static problems" : "Delete problem"}
                      >
                        <TrashIcon className="size-4 text-[#8b1e1e]" />
                      </button>
                    </>
                  )}
                  <div className="flex items-center gap-2 text-[#451a21]">
                    <span className="font-medium text-sm">Solve</span>
                    <ChevronRightIcon className="size-5" />
                  </div>
                </div>
              </div>
            </Link>
            ))
          ) : (
            <div className="ui-card p-8 text-center">
              <p className="text-black/50 font-light">
                No problems found matching your filters. Try adjusting your search or difficulty level.
              </p>
            </div>
          )}
        </div>

        {/* STATS FOOTER */}
        <div className="ui-card mt-8 p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-sm text-black/60 font-light uppercase tracking-wider mb-2">Showing Problems</div>
              <div className="text-4xl font-serif font-light text-[#451a21] mb-1">{filteredProblems.length}</div>
              <div className="text-xs text-black/50 font-light">out of {problems.length} total</div>
            </div>

            <div className="text-center">
              <div className="text-sm text-black/60 font-light uppercase tracking-wider mb-2">Easy</div>
              <div className="text-4xl font-serif font-light text-[#22c55e]">{filteredEasyCount}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-black/60 font-light uppercase tracking-wider mb-2">Medium</div>
              <div className="text-4xl font-serif font-light text-[#eab308]">{filteredMediumCount}</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-black/60 font-light uppercase tracking-wider mb-2">Hard</div>
              <div className="text-4xl font-serif font-light text-[#ef4444]">{filteredHardCount}</div>
            </div>
          </div>
        </div>
    </PageLayout>
  );
}
export default ProblemsPage;
