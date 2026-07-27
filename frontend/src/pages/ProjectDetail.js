import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  BookmarkSimple,
  GithubLogo,
  Globe,
  Plus,
  Check,
  Sparkle,
} from '@phosphor-icons/react';
import Header from '../components/Header';
import { projectService, milestoneService, updateService, aiService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const ProjectDetail = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [showAddUpdate, setShowAddUpdate] = useState(false);
  const [aiRoadmap, setAiRoadmap] = useState([]);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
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
    } catch (error) {
      console.error('Failed to load project:', error);
      toast.error('Failed to load project');
    } finally {
      setLoading(false);
    }
  };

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
      console.error('Follow error:', error);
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
      console.error('Bookmark error:', error);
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
      console.error('Failed to generate roadmap:', error);
      toast.error('Failed to generate roadmap');
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      title: formData.get('title'),
      description: formData.get('description'),
      order: milestones.length,
    };

    try {
      await milestoneService.createMilestone(projectId, data);
      toast.success('Milestone added');
      setShowAddMilestone(false);
      loadProject();
    } catch (error) {
      console.error('Failed to add milestone:', error);
      toast.error('Failed to add milestone');
    }
  };

  const handleToggleMilestone = async (milestoneId, currentStatus) => {
    const newStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await milestoneService.updateMilestone(milestoneId, { status: newStatus });
      loadProject();
      toast.success('Milestone updated');
    } catch (error) {
      console.error('Failed to update milestone:', error);
      toast.error('Failed to update milestone');
    }
  };

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      title: formData.get('title'),
      content: formData.get('content'),
      media: [],
    };

    try {
      await updateService.createUpdate(projectId, data);
      toast.success('Update posted');
      setShowAddUpdate(false);
      loadProject();
    } catch (error) {
      console.error('Failed to add update:', error);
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
        {/* Back Button */}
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
          {/* Cover Image */}
          {project.cover_image && (
            <div className="relative h-64 mb-8 rounded-sm overflow-hidden border border-white/10">
              <img src={project.cover_image} alt={project.title} className="w-full h-full object-cover" />
            </div>
          )}

          {/* Title & Actions */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <span
                  className={`status-badge status-${project.status}`}
                  data-testid="project-status"
                >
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

              {/* Owner */}
              {project.owner && (
                <div className="flex items-center gap-3 mb-6">
                  <img
                    src={project.owner.picture || 'https://via.placeholder.com/40'}
                    alt={project.owner.name}
                    className="w-10 h-10 rounded-full border-2 border-white/20"
                  />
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

              {/* Tech Stack */}
              {project.technology_stack && project.technology_stack.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {project.technology_stack.map((tech, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-white/5 border border-white/10 text-sm text-white/70 rounded-sm"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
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

              {/* Links */}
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

          {/* Full Description */}
          {project.full_description && (
            <div className="prose prose-invert max-w-none mb-8">
              <p className="text-white/80 leading-relaxed">{project.full_description}</p>
            </div>
          )}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Timeline Updates */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2
                  className="text-2xl font-bold"
                  style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
                >
                  Development Timeline
                </h2>
                {isOwner && (
                  <Dialog open={showAddUpdate} onOpenChange={setShowAddUpdate}>
                    <DialogTrigger asChild>
                      <Button
                        data-testid="add-update-btn"
                        className="bg-[#00E5FF] hover:bg-[#00D4EE] text-black font-bold"
                      >
                        <Plus size={16} className="mr-2" />
                        Post Update
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-[#0A0A0A] border-white/20 text-white">
                      <DialogHeader>
                        <DialogTitle>Post Development Update</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleAddUpdate} className="space-y-4">
                        <div>
                          <Label htmlFor="update-title">Update Title</Label>
                          <Input
                            id="update-title"
                            name="title"
                            required
                            className="bg-[#121216] border-white/20 text-white"
                          />
                        </div>
                        <div>
                          <Label htmlFor="update-content">Content</Label>
                          <Textarea
                            id="update-content"
                            name="content"
                            rows={6}
                            required
                            className="bg-[#121216] border-white/20 text-white"
                          />
                        </div>
                        <Button type="submit" className="w-full bg-[#00E5FF] hover:bg-[#00D4EE] text-black">
                          Post Update
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {updates.length === 0 ? (
                <div className="text-center py-12 bg-[#121216] border border-white/10 rounded-sm">
                  <p className="text-white/60">No updates yet</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {updates.map((update) => (
                    <div
                      key={update.update_id}
                      data-testid={`update-${update.update_id}`}
                      className="bg-[#121216] border border-white/10 p-6 rounded-sm"
                    >
                      <h3 className="text-xl font-bold mb-2">{update.title}</h3>
                      <p className="text-white/70 mb-4 leading-relaxed">{update.content}</p>
                      {update.ai_summary && (
                        <div className="bg-[#FF007F]/10 border border-[#FF007F]/20 p-4 rounded-sm mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkle size={16} className="text-[#FF007F]" />
                            <span className="text-xs font-bold text-[#FF007F] tracking-wider uppercase">
                              AI Summary
                            </span>
                          </div>
                          <p className="text-sm text-white/80">{update.ai_summary}</p>
                        </div>
                      )}
                      <p className="text-sm text-white/50">
                        {new Date(update.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Milestones */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                  Milestones
                </h3>
                {isOwner && (
                  <Dialog open={showAddMilestone} onOpenChange={setShowAddMilestone}>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        data-testid="add-milestone-btn"
                        className="bg-[#00FF66] hover:bg-[#00E055] text-black font-bold"
                      >
                        <Plus size={16} />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-[#0A0A0A] border-white/20 text-white">
                      <DialogHeader>
                        <DialogTitle>Add Milestone</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleAddMilestone} className="space-y-4">
                        <div>
                          <Label htmlFor="milestone-title">Milestone Title</Label>
                          <Input
                            id="milestone-title"
                            name="title"
                            required
                            className="bg-[#121216] border-white/20 text-white"
                          />
                        </div>
                        <div>
                          <Label htmlFor="milestone-description">Description</Label>
                          <Textarea
                            id="milestone-description"
                            name="description"
                            rows={3}
                            className="bg-[#121216] border-white/20 text-white"
                          />
                        </div>
                        <Button type="submit" className="w-full bg-[#00E5FF] hover:bg-[#00D4EE] text-black">
                          Add Milestone
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              <div className="space-y-3">
                {milestones.length === 0 ? (
                  <p className="text-white/60 text-sm">No milestones yet</p>
                ) : (
                  milestones.map((milestone, index) => (
                    <div
                      key={milestone.milestone_id}
                      data-testid={`milestone-${milestone.milestone_id}`}
                      className={`milestone-${milestone.status} flex items-start gap-3 p-3 bg-[#121216] border border-white/10 rounded-sm hover:border-white/20 transition-colors`}
                    >
                      <button
                        onClick={() => isOwner && handleToggleMilestone(milestone.milestone_id, milestone.status)}
                        disabled={!isOwner}
                        className={`milestone-circle flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                          isOwner ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        {milestone.status === 'COMPLETED' && <Check size={14} weight="bold" />}
                      </button>
                      <div className="flex-1">
                        <p className={`font-bold ${milestone.status === 'COMPLETED' ? 'line-through text-white/50' : ''}`}>
                          {milestone.title}
                        </p>
                        {milestone.description && (
                          <p className="text-sm text-white/60 mt-1">{milestone.description}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* AI Roadmap */}
            {isOwner && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <Sparkle size={20} className="text-[#FF007F]" />
                    AI Roadmap
                  </h3>
                  <Button
                    size="sm"
                    onClick={handleGenerateRoadmap}
                    disabled={loadingRoadmap}
                    data-testid="generate-roadmap-btn"
                    className="bg-[#FF007F] hover:bg-[#E0006F] text-white"
                  >
                    {loadingRoadmap ? 'Generating...' : 'Generate'}
                  </Button>
                </div>

                {aiRoadmap.length > 0 ? (
                  <div className="bg-[#FF007F]/10 border border-[#FF007F]/20 p-4 rounded-sm space-y-2">
                    {aiRoadmap.map((suggestion, index) => (
                      <div key={index} className="text-sm text-white/80 leading-relaxed">
                        {suggestion}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/60 text-sm">Generate AI suggestions for next steps</p>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetail;
