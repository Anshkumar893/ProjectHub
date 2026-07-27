import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkle } from '@phosphor-icons/react';
import Header from '../components/Header';
import { projectService, aiService } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';

const PROJECT_STATUSES = [
  'IDEA', 'PLANNING', 'RESEARCH', 'DESIGN', 'BACKEND', 'FRONTEND',
  'INTEGRATION', 'TESTING', 'DEPLOYMENT', 'MAINTENANCE', 'COMPLETED', 'ARCHIVED'
];

const CATEGORIES = [
  'Web App', 'Mobile App', 'Desktop App', 'API', 'Library', 'Tool',
  'Game', 'AI/ML', 'Blockchain', 'IoT', 'Other'
];

const CreateProject = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    short_description: '',
    full_description: '',
    cover_image: '',
    repository_url: '',
    demo_url: '',
    technology_stack: '',
    category: '',
    visibility: 'PUBLIC',
    status: 'IDEA',
    tags: '',
  });

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleGenerateSummary = async () => {
    if (!formData.full_description) {
      toast.error('Please enter a project description first');
      return;
    }

    setGeneratingSummary(true);
    try {
      const techStack = formData.technology_stack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const result = await aiService.generateProjectSummary(formData.full_description, techStack);
      handleChange('short_description', result.summary);
      toast.success('AI summary generated!');
    } catch (error) {
      console.error('Failed to generate summary:', error);
      toast.error('Failed to generate summary');
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const projectData = {
        ...formData,
        technology_stack: formData.technology_stack
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        tags: formData.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const newProject = await projectService.createProject(projectData);
      toast.success('Project created successfully!');
      navigate(`/projects/${newProject.project_id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error('Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070709]">
      <Header />

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          data-testid="back-btn"
          className="flex items-center gap-2 text-white/60 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-4xl sm:text-5xl font-black tracking-tighter mb-3"
            style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
          >
            Create New Project
          </h1>
          <p className="text-white/60 text-lg">Start documenting your development journey</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <Label htmlFor="title" className="text-white mb-2 block font-bold">
              Project Title *
            </Label>
            <Input
              id="title"
              data-testid="input-title"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="My Awesome Project"
              required
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Full Description */}
          <div>
            <Label htmlFor="full_description" className="text-white mb-2 block font-bold">
              Full Description *
            </Label>
            <Textarea
              id="full_description"
              data-testid="input-description"
              value={formData.full_description}
              onChange={(e) => handleChange('full_description', e.target.value)}
              placeholder="Describe your project in detail..."
              rows={6}
              required
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Short Description with AI */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="short_description" className="text-white font-bold">
                Short Description (2-3 sentences) *
              </Label>
              <Button
                type="button"
                onClick={handleGenerateSummary}
                disabled={generatingSummary || !formData.full_description}
                data-testid="generate-summary-btn"
                className="text-sm bg-[#FF007F] hover:bg-[#E0006F] text-white"
              >
                {generatingSummary ? (
                  'Generating...'
                ) : (
                  <>
                    <Sparkle size={16} className="mr-1" />
                    AI Summary
                  </>
                )}
              </Button>
            </div>
            <Textarea
              id="short_description"
              data-testid="input-short-description"
              value={formData.short_description}
              onChange={(e) => handleChange('short_description', e.target.value)}
              placeholder="A concise summary of your project"
              rows={3}
              required
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Technology Stack */}
          <div>
            <Label htmlFor="technology_stack" className="text-white mb-2 block font-bold">
              Technology Stack (comma-separated)
            </Label>
            <Input
              id="technology_stack"
              data-testid="input-tech-stack"
              value={formData.technology_stack}
              onChange={(e) => handleChange('technology_stack', e.target.value)}
              placeholder="React, Node.js, MongoDB, Python"
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Category & Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="category" className="text-white mb-2 block font-bold">
                Category
              </Label>
              <Select value={formData.category} onValueChange={(value) => handleChange('category', value)}>
                <SelectTrigger
                  data-testid="select-category"
                  className="bg-[#121216] border-white/20 text-white"
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-[#0A0A0A] border-white/20 text-white">
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status" className="text-white mb-2 block font-bold">
                Current Status *
              </Label>
              <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
                <SelectTrigger
                  data-testid="select-status"
                  className="bg-[#121216] border-white/20 text-white"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0A0A0A] border-white/20 text-white">
                  {PROJECT_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* URLs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="repository_url" className="text-white mb-2 block font-bold">
                Repository URL
              </Label>
              <Input
                id="repository_url"
                data-testid="input-repo-url"
                value={formData.repository_url}
                onChange={(e) => handleChange('repository_url', e.target.value)}
                placeholder="https://github.com/..."
                type="url"
                className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <Label htmlFor="demo_url" className="text-white mb-2 block font-bold">
                Demo URL
              </Label>
              <Input
                id="demo_url"
                data-testid="input-demo-url"
                value={formData.demo_url}
                onChange={(e) => handleChange('demo_url', e.target.value)}
                placeholder="https://..."
                type="url"
                className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* Cover Image */}
          <div>
            <Label htmlFor="cover_image" className="text-white mb-2 block font-bold">
              Cover Image URL
            </Label>
            <Input
              id="cover_image"
              data-testid="input-cover-image"
              value={formData.cover_image}
              onChange={(e) => handleChange('cover_image', e.target.value)}
              placeholder="https://..."
              type="url"
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Tags */}
          <div>
            <Label htmlFor="tags" className="text-white mb-2 block font-bold">
              Tags (comma-separated)
            </Label>
            <Input
              id="tags"
              data-testid="input-tags"
              value={formData.tags}
              onChange={(e) => handleChange('tags', e.target.value)}
              placeholder="machine-learning, web3, open-source"
              className="bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-4 pt-4">
            <Button
              type="submit"
              disabled={loading}
              data-testid="submit-project-btn"
              className="flex-1 bg-[#00E5FF] hover:bg-[#00D4EE] text-black font-bold py-6 text-lg"
            >
              {loading ? 'Creating...' : 'Create Project'}
            </Button>
            <Button
              type="button"
              onClick={() => navigate(-1)}
              variant="outline"
              className="px-8 border-white/20 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
};

export default CreateProject;
