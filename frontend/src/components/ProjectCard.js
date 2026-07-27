import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, BookmarkSimple } from '@phosphor-icons/react';

const ProjectCard = ({ project }) => {
  const getStatusColor = (status) => {
    const colors = {
      IDEA: '#FFD700',
      PLANNING: '#00E5FF',
      RESEARCH: '#8A2BE2',
      DESIGN: '#FF007F',
      BACKEND: '#00FF66',
      FRONTEND: '#00BFFF',
      INTEGRATION: '#FF8C00',
      TESTING: '#FF4500',
      DEPLOYMENT: '#32CD32',
      MAINTENANCE: '#87CEFA',
      COMPLETED: '#00FF66',
      ARCHIVED: '#808080',
    };
    return colors[status] || '#00E5FF';
  };

  return (
    <Link
      to={`/projects/${project.project_id}`}
      data-testid={`project-card-${project.project_id}`}
      className="block bg-[#121216] border border-white/10 rounded-sm overflow-hidden hover:border-white/30 hover:-translate-y-1 transition-all group"
    >
      {/* Cover Image */}
      <div className="relative h-48 bg-gradient-to-br from-[#00E5FF]/10 to-[#FF007F]/10 overflow-hidden">
        {project.cover_image ? (
          <img
            src={project.cover_image}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-6xl font-black text-white/10" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              {project.title.charAt(0)}
            </div>
          </div>
        )}
        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <span
            className="px-3 py-1 text-xs tracking-[0.2em] uppercase font-bold rounded-sm"
            style={{
              background: `${getStatusColor(project.status)}15`,
              color: getStatusColor(project.status),
            }}
          >
            {project.status}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-xl font-bold mb-2 line-clamp-1" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
          {project.title}
        </h3>
        <p className="text-white/60 text-sm mb-4 line-clamp-2 leading-relaxed">
          {project.short_description}
        </p>

        {/* Tech Stack */}
        {project.technology_stack && project.technology_stack.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {project.technology_stack.slice(0, 3).map((tech, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-white/5 border border-white/10 text-xs text-white/70 rounded-sm"
              >
                {tech}
              </span>
            ))}
            {project.technology_stack.length > 3 && (
              <span className="px-2 py-1 text-xs text-white/50">+{project.technology_stack.length - 3}</span>
            )}
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-white/60 mb-2">
            <span>Progress</span>
            <span className="font-mono">{project.progress || 0}%</span>
          </div>
          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#00E5FF] to-[#00FF66] transition-all duration-300"
              style={{ width: `${project.progress || 0}%` }}
            ></div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-white/50">
          <div className="flex items-center gap-1">
            <Eye size={16} />
            <span>{project.followers_count || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <BookmarkSimple size={16} />
            <span>{project.bookmarks_count || 0}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;
