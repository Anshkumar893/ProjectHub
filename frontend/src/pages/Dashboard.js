import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Rocket, BookmarkSimple, Bell } from '@phosphor-icons/react';
import { useAuth } from '../contexts/AuthContext';
import { projectService } from '../services/api';
import ProjectCard from '../components/ProjectCard';
import Header from '../components/Header';

const Dashboard = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, following, my-projects

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      const data = await projectService.getProjects();
      setProjects(data);
    } catch (error) {
      // Silent fail - empty state will render
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [filter, loadProjects]);

  return (
    <div className="min-h-screen bg-[#070709]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-12">
          <h1
            className="text-4xl sm:text-5xl font-black tracking-tighter mb-3"
            style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
          >
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-white/60 text-lg">What are you building today?</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          <Link
            to="/projects/new"
            data-testid="create-project-btn"
            className="bg-[#121216] border border-white/10 p-6 rounded-sm hover:border-[#00E5FF] hover:-translate-y-1 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#00E5FF]/20 rounded-sm flex items-center justify-center group-hover:bg-[#00E5FF]/30 transition-colors">
                <Plus size={24} weight="bold" className="text-[#00E5FF]" />
              </div>
              <div>
                <div className="font-bold text-lg">New Project</div>
                <div className="text-white/60 text-sm">Start documenting</div>
              </div>
            </div>
          </Link>

          <Link
            to="/explore"
            data-testid="explore-btn"
            className="bg-[#121216] border border-white/10 p-6 rounded-sm hover:border-[#FF007F] hover:-translate-y-1 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#FF007F]/20 rounded-sm flex items-center justify-center group-hover:bg-[#FF007F]/30 transition-colors">
                <Rocket size={24} weight="bold" className="text-[#FF007F]" />
              </div>
              <div>
                <div className="font-bold text-lg">Explore</div>
                <div className="text-white/60 text-sm">Discover projects</div>
              </div>
            </div>
          </Link>

          <Link
            to="/bookmarks"
            data-testid="bookmarks-btn"
            className="bg-[#121216] border border-white/10 p-6 rounded-sm hover:border-[#00FF66] hover:-translate-y-1 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#00FF66]/20 rounded-sm flex items-center justify-center group-hover:bg-[#00FF66]/30 transition-colors">
                <BookmarkSimple size={24} weight="bold" className="text-[#00FF66]" />
              </div>
              <div>
                <div className="font-bold text-lg">Bookmarks</div>
                <div className="text-white/60 text-sm">{user?.bookmarks_count || 0} saved</div>
              </div>
            </div>
          </Link>
        </div>

        {/* Projects Feed */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Latest Projects
            </h2>
            {/* Add filters later */}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-[#121216] border border-white/10 rounded-sm h-64 animate-pulse"
                ></div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-20">
              <Rocket size={64} weight="thin" className="text-white/20 mx-auto mb-4" />
              <p className="text-white/60 mb-4">No projects yet. Be the first!</p>
              <Link
                to="/projects/new"
                className="inline-block px-6 py-3 bg-[#00E5FF] text-black font-bold rounded-sm hover:bg-[#00D4EE] transition-colors"
              >
                Create Your First Project
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <ProjectCard key={project.project_id} project={project} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
