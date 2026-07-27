import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlass, Funnel } from '@phosphor-icons/react';
import Header from '../components/Header';
import ProjectCard from '../components/ProjectCard';
import { projectService } from '../services/api';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const PROJECT_STATUSES = [
  'IDEA',
  'PLANNING',
  'RESEARCH',
  'DESIGN',
  'BACKEND',
  'FRONTEND',
  'INTEGRATION',
  'TESTING',
  'DEPLOYMENT',
  'MAINTENANCE',
  'COMPLETED',
];

const Explore = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      const filters = {};
      if (statusFilter && statusFilter !== 'all') filters.status = statusFilter;
      if (categoryFilter && categoryFilter !== 'all') filters.category = categoryFilter;
      const data = await projectService.getProjects(filters);
      setProjects(data);
    } catch (error) {
      // Silent fail - empty state will render
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filteredProjects = projects.filter((project) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      project.title.toLowerCase().includes(query) ||
      project.short_description.toLowerCase().includes(query) ||
      project.technology_stack.some((tech) => tech.toLowerCase().includes(query))
    );
  });

  return (
    <div className="min-h-screen bg-[#070709]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-12">
          <h1
            className="text-4xl sm:text-5xl font-black tracking-tighter mb-3"
            style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
          >
            Explore Projects
          </h1>
          <p className="text-white/60 text-lg">Discover what developers are building</p>
        </div>

        {/* Filters */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="md:col-span-2 relative">
            <MagnifyingGlass
              size={20}
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40"
            />
            <Input
              data-testid="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects, technologies..."
              className="pl-10 bg-[#121216] border-white/20 text-white focus:border-[#00E5FF]"
            />
          </div>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger
              data-testid="filter-status"
              className="bg-[#121216] border-white/20 text-white"
            >
              <Funnel size={16} className="mr-2" />
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent className="bg-[#0A0A0A] border-white/20 text-white">
              <SelectItem value="all">All Statuses</SelectItem>
              {PROJECT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-[#121216] border border-white/10 rounded-sm h-64 animate-pulse"
              ></div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-white/60 mb-4">No projects found</p>
            <Link
              to="/projects/new"
              className="inline-block px-6 py-3 bg-[#00E5FF] text-black font-bold rounded-sm hover:bg-[#00D4EE] transition-colors"
            >
              Create First Project
            </Link>
          </div>
        ) : (
          <div>
            <p className="text-white/60 mb-6">
              {filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''} found
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((project) => (
                <ProjectCard key={project.project_id} project={project} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Explore;
