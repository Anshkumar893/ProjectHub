import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Code, Rocket, Users } from '@phosphor-icons/react';

const Landing = () => {
  const navigate = useNavigate();

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-black/60 backdrop-blur-xl border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code size={32} weight="bold" className="text-[#00E5FF]" />
            <span className="text-2xl font-black tracking-tighter" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              ProjectHub
            </span>
          </div>
          <button
            onClick={handleLogin}
            data-testid="landing-login-btn"
            className="px-6 py-2 bg-[#00E5FF] text-black font-bold text-sm tracking-wide rounded-sm hover:bg-[#00D4EE] transition-colors"
          >
            Sign In with Google
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-4xl">
            <div className="text-xs tracking-[0.3em] uppercase text-[#00E5FF] font-bold mb-6">
              The Social Network for Builders
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tighter mb-6" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Don't just show the result.
              <br />
              <span className="text-[#00E5FF]">Show the journey.</span>
            </h1>
            <p className="text-xl text-white/70 mb-8 leading-relaxed max-w-2xl">
              ProjectHub is where developers document their complete development journey.
              From idea to deployment. Every update, every milestone, every iteration.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleLogin}
                data-testid="hero-cta-btn"
                className="px-8 py-4 bg-[#00E5FF] text-black font-bold rounded-sm hover:bg-[#00D4EE] transition-transform hover:-translate-y-1 flex items-center gap-2"
              >
                Start Building
                <ArrowRight size={20} weight="bold" />
              </button>
              <button
                onClick={() => navigate('/explore')}
                data-testid="explore-projects-btn"
                className="px-8 py-4 bg-transparent border-2 border-white/20 text-white font-bold rounded-sm hover:border-white/40 hover:bg-white/5 transition-all"
              >
                Explore Projects
              </button>
            </div>
          </div>

          {/* Hero Image */}
          <div className="mt-16 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-[#00E5FF]/20 to-[#FF007F]/20 blur-3xl"></div>
            <img
              src="https://images.pexels.com/photos/5496464/pexels-photo-5496464.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
              alt="Developer coding"
              className="relative w-full h-[400px] object-cover rounded-sm border border-white/10"
            />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6 bg-[#121216]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="text-xs tracking-[0.3em] uppercase text-[#00E5FF] font-bold mb-4">
              Why ProjectHub
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Projects are the center
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="bg-[#070709] border border-white/10 p-8 rounded-sm hover:-translate-y-2 transition-transform">
              <div className="w-12 h-12 bg-[#00E5FF]/20 rounded-sm flex items-center justify-center mb-6">
                <Code size={24} weight="bold" className="text-[#00E5FF]" />
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                Document Everything
              </h3>
              <p className="text-white/60 leading-relaxed">
                Share development updates, milestones, decisions, and iterations. Make your development process transparent.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#070709] border border-white/10 p-8 rounded-sm hover:-translate-y-2 transition-transform">
              <div className="w-12 h-12 bg-[#FF007F]/20 rounded-sm flex items-center justify-center mb-6">
                <Rocket size={24} weight="bold" className="text-[#FF007F]" />
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                AI-Powered Insights
              </h3>
              <p className="text-white/60 leading-relaxed">
                Get AI-generated summaries, roadmap suggestions, and technology recommendations as you build.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#070709] border border-white/10 p-8 rounded-sm hover:-translate-y-2 transition-transform">
              <div className="w-12 h-12 bg-[#00FF66]/20 rounded-sm flex items-center justify-center mb-6">
                <Users size={24} weight="bold" className="text-[#00FF66]" />
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                Follow Projects, Not People
              </h3>
              <p className="text-white/60 leading-relaxed">
                Discover and follow projects you're interested in. See how they evolve from idea to reality.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-black tracking-tighter mb-6" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
            Ready to document your next project?
          </h2>
          <p className="text-xl text-white/70 mb-8">
            Join developers who are making their development process transparent.
          </p>
          <button
            onClick={handleLogin}
            data-testid="cta-signup-btn"
            className="px-10 py-4 bg-[#00E5FF] text-black font-bold text-lg rounded-sm hover:bg-[#00D4EE] transition-transform hover:-translate-y-1 inline-flex items-center gap-3"
          >
            Get Started Free
            <ArrowRight size={24} weight="bold" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/10">
        <div className="max-w-7xl mx-auto text-center text-white/40 text-sm">
          <p>© 2026 ProjectHub. Built for developers, by developers.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
