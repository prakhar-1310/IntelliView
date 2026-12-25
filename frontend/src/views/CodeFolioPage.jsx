"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import { TrendingUp, Settings } from "lucide-react";
import CodeFolioStats from "../components/CodeFolio/CodeFolioStats";
import CodeFolioProblems from "../components/CodeFolio/CodeFolioProblems";
import CodeFolioContests from "../components/CodeFolio/CodeFolioContests";
import CompetitiveProgramming from "../components/CodeFolio/CompetitiveProgramming";
import ContestRankings from "../components/CodeFolio/ContestRankings";
import UsernameSetupModal from "../components/CodeFolio/UsernameSetupModal";
import CodeFolioProfile from "../components/CodeFolio/CodeFolioProfile";
import CodeFolioCard from "../components/CodeFolio/CodeFolioCard";
import { getLeetCodeStats, getCodeForcesStats, fetchCodeFolioUsernames, saveCodeFolioUsernames } from "../api/codefolio";
import toast from "react-hot-toast";

const CACHE_KEYS = {
  usernames: 'codefolio_usernames_cache',
  profileData: 'codefolio_profiledata_cache',
  platformStatus: 'codefolio_platformstatus_cache',
  userId: 'codefolio_user_id_cache'
};

function CodeFolioPage() {
  const { user } = useUser();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [usernames, setUsernames] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [platformStatus, setPlatformStatus] = useState({
    leetcode: false,
    codeforces: false,
  });

  useEffect(() => {
    const loadUsernames = async () => {
      setLoading(true);
      
      // Check if cache exists and belongs to current user
      const cachedUserId = sessionStorage.getItem(CACHE_KEYS.userId);
      const cachedUsernames = sessionStorage.getItem(CACHE_KEYS.usernames);
      const cachedProfileData = sessionStorage.getItem(CACHE_KEYS.profileData);
      const cachedPlatformStatus = sessionStorage.getItem(CACHE_KEYS.platformStatus);
      
      // If user changed (logged out and logged back in), clear cache
      if (cachedUserId && cachedUserId !== user?.id) {
        sessionStorage.removeItem(CACHE_KEYS.usernames);
        sessionStorage.removeItem(CACHE_KEYS.profileData);
        sessionStorage.removeItem(CACHE_KEYS.platformStatus);
        sessionStorage.removeItem(CACHE_KEYS.userId);
      } else if (cachedUsernames && cachedProfileData && cachedUserId === user?.id) {
        // Use cached data
        const parsedUsernames = JSON.parse(cachedUsernames);
        const parsedProfileData = JSON.parse(cachedProfileData);
        const parsedPlatformStatus = cachedPlatformStatus ? JSON.parse(cachedPlatformStatus) : { leetcode: false, codeforces: false };
        setUsernames(parsedUsernames);
        setProfileData(parsedProfileData);
        setPlatformStatus(parsedPlatformStatus);
        setLoading(false);
        return;
      }
      
      try {
        // Try to fetch from backend
        const response = await fetchCodeFolioUsernames();
        if (response && response.success && response.data) {
          setUsernames(response.data);
          // Store usernames in cache
          sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(response.data));
          sessionStorage.setItem(CACHE_KEYS.userId, user?.id);
          fetchProfileData(response.data);
        } else {
          // Fallback to localStorage if backend empty
          const savedUsernames = localStorage.getItem(`codefolio_usernames_${user?.id}`);
          if (savedUsernames) {
            const parsed = JSON.parse(savedUsernames);
            setUsernames(parsed);
            sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(parsed));
            sessionStorage.setItem(CACHE_KEYS.userId, user?.id);
            fetchProfileData(parsed);
          } else {
            setShowSetupModal(true);
            setLoading(false);
          }
        }
      } catch (error) {
        // Fallback to localStorage on error
        const savedUsernames = localStorage.getItem(`codefolio_usernames_${user?.id}`);
        if (savedUsernames) {
          const parsed = JSON.parse(savedUsernames);
          setUsernames(parsed);
          sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(parsed));
          sessionStorage.setItem(CACHE_KEYS.userId, user?.id);
          fetchProfileData(parsed);
        } else {
          setShowSetupModal(true);
          setLoading(false);
        }
      }
    };
    if (user) loadUsernames();
  }, [user]);

  const fetchProfileData = async (usernames) => {
    setLoading(true);
    const mockData = {
      totalQuestions: 0,
      totalActivedays: 0,
      easy: 0,
      medium: 0,
      hard: 0,
      leetcodeRanking: 0,
      leetcodeContests: 0,
      leetcodeRating: 0,
      codeforcesRating: 0,
      codeforcesMaxRating: 0,
      codeforcesRank: "",
      codeforcesContests: 0,
      codeforcesProblems: 0,
      badges: [],
      submissionCalendar: null,
    };
    
    let leetcodeQuestions = 0;
    let codeforcesQuestions = 0;
    let leetcodeActiveDays = 0;
    let codeforcesActiveDays = 0;
    let leetcodeDataFetched = false;
    let codeforcesDataFetched = false;
    
    const newPlatformStatus = {
      leetcode: false,
      codeforces: false,
    };
    
    try {
      // Fetch LeetCode data
      if (usernames.leetcode) {
        try {
          toast.loading('Fetching LeetCode data...', { id: 'leetcode-fetch' });
          const leetcodeResponse = await getLeetCodeStats(usernames.leetcode);
          if (leetcodeResponse.success && leetcodeResponse.data) {
            const lcData = leetcodeResponse.data;
            
            console.log('LeetCode Response Data:', lcData);
            
            // Parse LeetCode data structure
            leetcodeQuestions = lcData.totalQuestions || 0;
            leetcodeActiveDays = lcData.activeDays || 0;
            mockData.easy = lcData.easy || 0;
            mockData.medium = lcData.medium || 0;
            mockData.hard = lcData.hard || 0;
            mockData.leetcodeRanking = lcData.contestRanking || lcData.ranking || 0;
            mockData.leetcodeRating = lcData.contestRating || 0;
            mockData.leetcodeContests = lcData.contestsAttended || 0;
            mockData.leetcodeProblems = leetcodeQuestions;
            mockData.badges = Array.isArray(lcData.badges) ? lcData.badges : [];
            mockData.submissionCalendar = lcData.submissionCalendar || null;
            leetcodeDataFetched = true;
            newPlatformStatus.leetcode = true;
            
            toast.success('LeetCode data loaded', { id: 'leetcode-fetch' });
            
            console.log('Mapped LeetCode Data:', {
              rating: mockData.leetcodeRating,
              ranking: mockData.leetcodeRanking,
              contests: mockData.leetcodeContests,
              badgesCount: mockData.badges.length,
              questions: leetcodeQuestions,
              activeDays: leetcodeActiveDays
            });
          } else {
            const errorMsg = leetcodeResponse.message || "Could not fetch LeetCode data";
            toast.error(errorMsg, { id: 'leetcode-fetch' });
            console.log("LeetCode API Response:", leetcodeResponse);
            newPlatformStatus.leetcode = false;
          }
        } catch (error) {
          console.error("Error fetching LeetCode data:", error);
          toast.error("Error connecting to LeetCode API", { id: 'leetcode-fetch' });
          newPlatformStatus.leetcode = false;
        }
      }
      
      // Fetch CodeForces data
      if (usernames.codeforces) {
        try {
          toast.loading('Fetching CodeForces data...', { id: 'codeforces-fetch' });
          const cfResponse = await getCodeForcesStats(usernames.codeforces);
          if (cfResponse.success && cfResponse.data) {
            codeforcesQuestions = cfResponse.data.problemsSolved || 0;
            codeforcesActiveDays = cfResponse.data.activeDays || 0;
            mockData.codeforcesRating = cfResponse.data.rating || 0;
            mockData.codeforcesMaxRating = cfResponse.data.maxRating || 0;
            mockData.codeforcesRank = cfResponse.data.rank || "";
            mockData.codeforcesProblems = codeforcesQuestions;
            mockData.codeforcesContests = cfResponse.data.contests || 0;
            codeforcesDataFetched = true;
            newPlatformStatus.codeforces = true;
            
            toast.success('CodeForces data loaded', { id: 'codeforces-fetch' });
            
            console.log('Mapped CodeForces Data:', {
              rating: mockData.codeforcesRating,
              rank: mockData.codeforcesRank,
              problemsSolved: codeforcesQuestions,
              activeDays: codeforcesActiveDays
            });
          } else {
            const errorMsg = cfResponse.message || "Could not fetch CodeForces data";
            toast.error(errorMsg, { id: 'codeforces-fetch' });
            console.log("CodeForces API Response:", cfResponse);
            newPlatformStatus.codeforces = false;
          }
        } catch (error) {
          console.error("Error fetching CodeForces data:", error);
          toast.error("Error connecting to CodeForces API", { id: 'codeforces-fetch' });
          newPlatformStatus.codeforces = false;
        }
      }
      
      if (usernames.codechef) {
        toast("CodeChef integration coming soon!", { icon: 'ℹ️' });
      }
      
      // Calculate total questions and active days from all platforms
      mockData.totalQuestions = leetcodeQuestions + codeforcesQuestions;
      mockData.totalActivedays = leetcodeActiveDays + codeforcesActiveDays;
      
      console.log('Total Aggregation:', {
        leetcodeQuestions,
        codeforcesQuestions,
        totalQuestions: mockData.totalQuestions,
        leetcodeActiveDays,
        codeforcesActiveDays,
        totalActiveDays: mockData.totalActivedays
      });
      
      // Only set profile data if at least one platform was successfully fetched
      if (!leetcodeDataFetched && !codeforcesDataFetched) {
        setProfileData(null);
        setPlatformStatus(newPlatformStatus);
      } else {
        setProfileData(mockData);
        setPlatformStatus(newPlatformStatus);
        // Cache the profile data and platform status for this session
        sessionStorage.setItem(CACHE_KEYS.profileData, JSON.stringify(mockData));
        sessionStorage.setItem(CACHE_KEYS.platformStatus, JSON.stringify(newPlatformStatus));
      }
      
    } catch (error) {
      console.error("Error fetching profile data:", error);
      toast.error("Error loading data");
      setProfileData(null);
      setPlatformStatus(newPlatformStatus);
    }
    
    setLoading(false);
  };

  const handleSaveUsernames = async (newUsernames) => {
    try {
      // Clear cached profile data and platform status since usernames changed
      sessionStorage.removeItem(CACHE_KEYS.profileData);
      sessionStorage.removeItem(CACHE_KEYS.platformStatus);
      
      // Save to backend
      const response = await saveCodeFolioUsernames(newUsernames);
      if (response && response.success) {
        setUsernames(newUsernames);
        // Update usernames cache
        sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(newUsernames));
        fetchProfileData(newUsernames);
        toast.success("Usernames saved to database!");
      } else {
        toast.error("Failed to save to database, saving locally.");
        localStorage.setItem(`codefolio_usernames_${user?.id}`, JSON.stringify(newUsernames));
        setUsernames(newUsernames);
        sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(newUsernames));
        fetchProfileData(newUsernames);
      }
    } catch (error) {
      toast.error("Error saving to database, saving locally.");
      localStorage.setItem(`codefolio_usernames_${user?.id}`, JSON.stringify(newUsernames));
      setUsernames(newUsernames);
      sessionStorage.setItem(CACHE_KEYS.usernames, JSON.stringify(newUsernames));
      fetchProfileData(newUsernames);
    }
  };

  const pageProps = {
    icon: <TrendingUp className="size-6" />,
    title: "CodeFolio",
    subtitle: "Your unified coding progress dashboard",
  };

  if (loading) {
    return (
      <PageLayout {...pageProps}>
        <div className="flex items-center justify-center min-h-96">
          <Spinner label="Fetching your coding statistics..." />
        </div>
      </PageLayout>
    );
  }

  // The backend returns empty strings for a user who has not set anything up yet
  const hasUsernames = Boolean(usernames?.leetcode || usernames?.codeforces || usernames?.codechef);

  if (!hasUsernames || !profileData) {
    return (
      <PageLayout {...pageProps}>
        <div className="ui-card max-w-2xl mx-auto p-10 text-center">
          <h2 className="text-2xl font-light text-primary mb-3">
            {hasUsernames ? "Unable to Load Data" : "Welcome to CodeFolio"}
          </h2>
          <p className="text-black/60 font-light mb-8">
            {hasUsernames
              ? "We couldn't fetch your data from the coding platforms. Please check your usernames or try again later."
              : "Set up your coding platform usernames to start tracking your progress across LeetCode and Codeforces."}
          </p>
          <button onClick={() => setShowSetupModal(true)} className="ui-btn ui-btn-primary">
            <Settings className="size-4" />
            {hasUsernames ? "Update Settings" : "Setup Usernames"}
          </button>
        </div>
        <UsernameSetupModal
          isOpen={showSetupModal}
          onClose={() => setShowSetupModal(false)}
          onSave={handleSaveUsernames}
          existingUsernames={usernames}
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout
      {...pageProps}
      actions={
        <button onClick={() => setShowSetupModal(true)} className="ui-btn ui-btn-outline">
          <Settings className="size-4" />
          Settings
        </button>
      }
    >
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Profile */}
          <div className="lg:col-span-1">
            <CodeFolioProfile 
              user={user} 
              usernames={usernames} 
              onOpenCard={() => setShowCard(true)}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Main Grid Layout - matching reference image */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Left Column */}
              <div className="space-y-6">
                {/* Total Questions & Active Days */}
                {platformStatus.leetcode && profileData && (
                  <CodeFolioStats stats={profileData} />
                )}
                
                {/* Problems Solved */}
                {platformStatus.leetcode && profileData && (
                  <CodeFolioProblems stats={profileData} />
                )}
                
                {/* Competitive Programming */}
                {platformStatus.codeforces && profileData && (
                  <CompetitiveProgramming codeforcesProblems={profileData.codeforcesProblems} />
                )}
              </div>
              
              {/* Right Column */}
              <div className="space-y-6">
                {/* Total Contests with awards */}
                {(platformStatus.leetcode || platformStatus.codeforces) && profileData && (
                  <CodeFolioContests
                    leetcodeContests={profileData.leetcodeContests}
                    codeforcesContests={profileData.codeforcesContests}
                    badges={profileData.badges}
                    hasLeetCode={platformStatus.leetcode}
                    hasCodeForces={platformStatus.codeforces}
                  />
                )}
                
                {/* Contest Rankings */}
                {(platformStatus.leetcode || platformStatus.codeforces) && profileData && (
                  <ContestRankings
                    leetcodeRating={profileData.leetcodeRating}
                    codeforcesRating={profileData.codeforcesRating}
                    codeforcesMaxRating={profileData.codeforcesMaxRating}
                    codeforcesRank={profileData.codeforcesRank}
                    hasLeetCode={platformStatus.leetcode}
                    hasCodeForces={platformStatus.codeforces}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

      <UsernameSetupModal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onSave={handleSaveUsernames}
        existingUsernames={usernames}
      />

      <CodeFolioCard
        isOpen={showCard}
        onClose={() => setShowCard(false)}
        user={user}
        usernames={usernames}
        stats={profileData}
      />
    </PageLayout>
  );
}

export default CodeFolioPage;
