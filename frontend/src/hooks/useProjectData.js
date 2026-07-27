import { useState, useEffect, useCallback } from 'react';
import {
  projectService,
  milestoneService,
  updateService,
} from '../services/api';

/**
 * Custom hook for loading and managing project data
 * Fetches project, milestones, updates, follow status, and bookmark status
 */
export const useProjectData = (projectId) => {
  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    const [projectData, milestonesData, updatesData, followStatus, bookmarkStatus] = await Promise.all([
      projectService.getProject(projectId),
      milestoneService.getProjectMilestones(projectId),
      updateService.getProjectUpdates(projectId),
      projectService.checkFollowing(projectId).catch(() => ({ is_following: false })),
      projectService.checkBookmarked(projectId).catch(() => ({ is_bookmarked: false })),
    ]);
    setProject(projectData);
    setMilestones(milestonesData);
    setUpdates(updatesData);
    setIsFollowing(followStatus.is_following);
    setIsBookmarked(bookmarkStatus.is_bookmarked);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadProject().catch(() => setLoading(false));
  }, [loadProject]);

  return {
    project,
    milestones,
    updates,
    loading,
    isFollowing,
    setIsFollowing,
    isBookmarked,
    setIsBookmarked,
    reload: loadProject,
  };
};

export default useProjectData;
