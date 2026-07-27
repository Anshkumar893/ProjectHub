import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  BookmarkSimple,
  GithubLogo,
  Globe,
  Check,
} from '@phosphor-icons/react';
import Header from '../components/Header';
import MilestoneList from '../components/MilestoneList';
import UpdateList from '../components/UpdateList';
import RoadmapSection from '../components/RoadmapSection';
import { projectService, milestoneService, updateService, aiService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useProjectData } from '../hooks/useProjectData';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const ProjectDetail = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    project,
    milestones,
    updates,
    loading,
    isFollowing,
    setIsFollowing,
    isBookmarked,
    setIsBookmarked,
    reload,
  } = useProjectData(projectId);

  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [showAddUpdate, setShowAddUpdate] = useState(false);
  const [aiRoadmap, setAiRoadmap] = useState([]);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);

  const handleFollow = async () => {
    try {
      if (isFollowing) {
        await projectService.unfollowProject(projectId);
        setIsFollowing(false);
        toast.success('Unfollowed project');
      } else {
        await projectService.followProject(projectId);
        setIsFollowing(true);
        toast.success('Following project');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleBookmark = async () => {
    try {
      if (isBookmarked) {
        await projectService.unbookmarkProject(projectId);
        setIsBookmarked(false);
        toast.success('Bookmark removed');
      } else {
        await projectService.bookmarkProject(projectId);
        setIsBookmarked(true);
        toast.success('Project bookmarked');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    }
  };

  const handleGenerateRoadmap = async () => {
    if (!project) return;
    setLoadingRoadmap(true);
    try {
      const result = await aiService.generateRoadmap(
        project.full_description || project.short_description,
        project.status,
        project.technology_stack
      );
      setAiRoadmap(result.suggestions);
      toast.success('AI roadmap generated!');
    } catch (error) {
      toast.error('Failed to generate roadmap');
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      await milestoneService.createMilestone(projectId, {
        title: formData.get('title'),
        description: formData.get('description'),
        order: milestones.length,
      });
      toast.success('Milestone added');
      setShowAddMilestone(false);
      reload();
    } catch (error) {
      toast.error('Failed to add milestone');
    }
  };

  const handleToggleMilestone = async (milestoneId, currentStatus) => {
    const newStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await milestoneService.updateMilestone(milestoneId, { status: newStatus });
      reload();
      toast.success('Milestone updated');
    } catch (error) {
      toast.error('Failed to update milestone');
    }
  };

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      await updateService.createUpdate(projectId, {
        title: formData.get('title'),
        content: formData.get('content'),
        media: [],
      });
      toast.success('Update posted');
      setShowAddUpdate(false);
      reload();
    } catch (error) {
      toast.error('Failed to add update');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709]">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="inline-block w-12 h-12 border-4 border-[#00E5FF] border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-white/60">Loading project...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#070709]">
        <Header />
        <div className="text-center py-20">
          <p className="text-white/60">Project not found</p>
        </div>
      </div>
    );
  }

  const isOwner = user?.user_id === project.owner_id;

  return (
    <div className="min-h-screen bg-[#070709]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <button
          onClick={() => navigate(-1)}
          data-testid="back-btn"
          className="flex items-center gap-2 text-white/60 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        {/* Project Header */}
        <div className="mb-12">
          {project.cover_image && (
            <div className="relative h-64 mb-8 rounded-sm overflow-hidden border border-white/10">
              <img src={project.cover_image} alt={project.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <span className={`status-badge status-${project.status}`} data-testid="project-status">
                  {project.status}
                </span>
                {project.category && (
                  <span className="px-3 py-1 bg-white/5 border border-white/10 text-xs text-white/70 rounded-sm">
                    {project.category}
                  </span>
                )}
              </div>
              <h1
                className="text-4xl sm:text-5xl font-black tracking-tighter mb-4"
                style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
                data-testid="project-title"
              >
                {project.title}
              </h1>
              <p className="text-xl text-white/70 mb-6">{project.short_description}</p>

              {project.owner && (
                <div className="flex items-center gap-3 mb-6">
                  {project.owner.picture ? (
                    <img
                      src={project.owner.picture}
                      alt={project.owner.name}
                      className="w-10 h-10 rounded-full border-2 border-white/20 object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full border-2 border-white/20 bg-[#00E5FF] flex items-center justify-center text-black font-bold">
                      {project.owner.name?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div>
                    <Link
                      to={`/profile/${project.owner.user_id}`}
                      className="font-bold hover:text-[#00E5FF] transition-colors"
                    >
                      {project.owner.name}
                    </Link>
                    <p className="text-sm text-white/50">Project Owner</p>
                  </div>
                </div>
              )}

              {project.technology_stack && project.technology_stack.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {project.technology_stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1 bg-white/5 border border-white/10 text-sm text-white/70 rounded-sm"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {!isOwner && (
                <>
                  <Button
                    onClick={handleFollow}
                    data-testid="follow-btn"
                    className={`${
                      isFollowing
                        ? 'bg-white/10 hover:bg-white/20 text-white'
                        : 'bg-[#00E5FF] hover:bg-[#00D4EE] text-black'
                    } font-bold`}
                  >
                    {isFollowing ? <Check size={20} className="mr-2" /> : <Eye size={20} className="mr-2" />}
                    {isFollowing ? 'Following' : 'Follow'}
                  </Button>
                  <Button
                    onClick={handleBookmark}
                    data-testid="bookmark-btn"
                    variant="outline"
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <BookmarkSimple size={20} weight={isBookmarked ? 'fill' : 'regular'} className="mr-2" />
                    {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                  </Button>
                </>
              )}

              <div className="flex gap-2">
                {project.repository_url && (
                  <a
                    href={project.repository_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="repo-link"
                    className="p-2 bg-white/5 border border-white/10 rounded-sm hover:bg-white/10 transition-colors"
                  >
                    <GithubLogo size={20} />
                  </a>
                )}
                {project.demo_url && (
                  <a
                    href={project.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="demo-link"
                    className="p-2 bg-white/5 border border-white/10 rounded-sm hover:bg-white/10 transition-colors"
                  >
                    <Globe size={20} />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between text-sm text-white/60 mb-2">
              <span className="font-bold">Overall Progress</span>
              <span className="font-mono font-bold text-lg text-[#00E5FF]">{project.progress || 0}%</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#00E5FF] to-[#00FF66] transition-all duration-500"
                style={{ width: `${project.progress || 0}%` }}
              ></div>
            </div>
          </div>

          {project.full_description && (
            <div className="prose prose-invert max-w-none mb-8">
              <p className="text-white/80 leading-relaxed">{project.full_description}</p>
            </div>
          )}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <UpdateList
              updates={updates}
              isOwner={isOwner}
              onAdd={handleAddUpdate}
              showAdd={showAddUpdate}
              setShowAdd={setShowAddUpdate}
            />
          </div>

          <div className="space-y-6">
            <MilestoneList
              milestones={milestones}
              isOwner={isOwner}
              onToggle={handleToggleMilestone}
              onAdd={handleAddMilestone}
              showAdd={showAddMilestone}
              setShowAdd={setShowAddMilestone}
            />

            {isOwner && (
              <RoadmapSection
                suggestions={aiRoadmap}
                loading={loadingRoadmap}
                onGenerate={handleGenerateRoadmap}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetail;
