/**
 * ============================================================
 * AI Job Copilot — Premium Dark Dashboard
 * ============================================================
 *
 * CRITICAL CSS DEPENDENCY:
 * This component requires Tailwind CSS v4 to be configured.
 * Ensure your `src/index.css` contains:
 *
 *   @import "tailwindcss";
 *
 * And that `@tailwindcss/vite` is registered in `vite.config.js`.
 * Without this, none of the utility classes below will render.
 *
 * ============================================================
 * Design System:
 *   - Theme:        Deep dark (slate-950 base)
 *   - Surfaces:     Glassmorphism (bg-slate-900/50 + backdrop-blur)
 *   - Typography:   Inter / system sans-serif, tracking-tight headers
 *   - Elevation:    Layered shadows with colored highlights
 *   - Interaction:  Illuminated borders, micro-transforms on hover
 * ============================================================
 */

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  FileText,
  Plus,
  Loader2,
  Building2,
  Sparkles,
  TrendingUp,
  Clock,
  ArrowRight,
  Search,
} from 'lucide-react';

// ─── API Base URL ─────────────────────────────────────────────
const API_BASE = 'http://127.0.0.1:8000';

export default function App() {
  // ── State ────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    company: '',
    role: '',
    description: '',
  });

  // ── Data Fetching (unchanged logic) ──────────────────────────
  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/jobs`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data);
      } else {
        console.error('Failed to fetch jobs');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'jobs') {
      fetchJobs();
    }
  }, [activeTab]);

  // ── Form Handlers (unchanged logic) ──────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.company || !formData.role) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (response.ok) {
        setFormData({ company: '', role: '', description: '' });
        fetchJobs();
      } else {
        console.error('Failed to submit job');
      }
    } catch (error) {
      console.error('Error submitting job:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Sidebar Navigation Items ─────────────────────────────────
  const navItems = [
    { id: 'jobs', label: 'Job Tracker', icon: Briefcase },
    { id: 'resume', label: 'Resume Builder', icon: FileText },
  ];

  // ── Stat Cards (derived from job data) ───────────────────────
  const stats = [
    {
      label: 'Total Applications',
      value: jobs.length,
      icon: Briefcase,
      gradient: 'from-blue-500 to-cyan-400',
      shadow: 'shadow-blue-500/10',
    },
    {
      label: 'Active Tracking',
      value: jobs.length,
      icon: TrendingUp,
      gradient: 'from-emerald-500 to-teal-400',
      shadow: 'shadow-emerald-500/10',
    },
    {
      label: 'This Week',
      value: jobs.length > 3 ? 3 : jobs.length,
      icon: Clock,
      gradient: 'from-violet-500 to-purple-400',
      shadow: 'shadow-violet-500/10',
    },
  ];

  // ═══════════════════════════════════════════════════════════════
  //  R E N D E R
  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="flex h-screen bg-slate-950 font-sans text-slate-300 antialiased">

      {/* ──────────────────────────────────────────────────────────
          SIDEBAR — Compact glassmorphic navigation rail
          ────────────────────────────────────────────────────────── */}
      <aside className="w-72 flex flex-col border-r border-slate-800/50 bg-slate-900/50 backdrop-blur-xl">
        {/* Brand */}
        <div className="px-6 py-7">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Job Copilot
              </h1>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-widest">
                AI-Powered
              </p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-5 h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent" />

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1.5">
          {navItems.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`
                  group w-full flex items-center gap-3 px-4 py-3 rounded-xl
                  font-medium text-sm transition-all duration-300 cursor-pointer
                  ${isActive
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-lg shadow-blue-500/5'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                  }
                `}
              >
                <Icon className={`w-[18px] h-[18px] transition-colors duration-300 ${
                  isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                }`} />
                {label}
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 shadow-sm shadow-blue-400/50" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4">
          <div className="px-4 py-3.5 rounded-xl bg-gradient-to-r from-blue-600/10 to-indigo-600/10 border border-blue-500/10">
            <p className="text-xs font-semibold text-blue-400 mb-0.5">Pro Tip</p>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Add detailed descriptions to improve AI-powered resume matching.
            </p>
          </div>
        </div>
      </aside>

      {/* ──────────────────────────────────────────────────────────
          MAIN CONTENT AREA
          ────────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-10 lg:px-12 lg:py-12">

          {activeTab === 'resume' ? (
            /* ── Resume Builder Placeholder ─────────────────────── */
            <div className="flex flex-col items-center justify-center h-[65vh] text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-violet-500/20 flex items-center justify-center backdrop-blur-sm">
                  <FileText className="w-9 h-9 text-violet-400" />
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500/90 flex items-center justify-center">
                  <span className="text-[9px] font-bold text-black">!</span>
                </div>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white mb-3">
                Resume Builder
              </h2>
              <p className="text-slate-500 max-w-md leading-relaxed mb-8">
                Our AI-powered resume builder is currently under construction.
                We're crafting something extraordinary — check back soon.
              </p>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-900/50 border border-slate-800/50 px-4 py-2 rounded-full backdrop-blur-sm">
                <Clock className="w-3.5 h-3.5" />
                Coming Soon
              </div>
            </div>
          ) : (
            /* ── Job Tracker View ───────────────────────────────── */
            <div className="space-y-8">

              {/* Page Header */}
              <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-glow-pulse" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Live Dashboard
                    </span>
                  </div>
                  <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-white">
                    Job Tracker
                  </h2>
                  <p className="text-slate-500 mt-1.5 text-base">
                    Manage and track your job applications in one place.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-900/50 border border-slate-800/50 rounded-xl px-4 py-2.5 backdrop-blur-sm">
                  <Search className="w-3.5 h-3.5" />
                  <span className="font-medium">{jobs.length} application{jobs.length !== 1 ? 's' : ''} tracked</span>
                </div>
              </header>

              {/* ── Stats Row ─────────────────────────────────── */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className={`
                      relative overflow-hidden rounded-2xl p-5
                      bg-slate-900/50 backdrop-blur-xl
                      border border-slate-800/50
                      hover:border-slate-700/60 transition-all duration-300
                      ${stat.shadow} shadow-2xl
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">{stat.label}</p>
                        <p className="text-3xl font-bold tracking-tight text-white">{stat.value}</p>
                      </div>
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center opacity-80`}>
                        <stat.icon className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    {/* Decorative gradient bar */}
                    <div className={`absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r ${stat.gradient} opacity-40`} />
                  </div>
                ))}
              </section>

              {/* ── Add Job Form ───────────────────────────────── */}
              <section className="rounded-2xl bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 shadow-2xl shadow-blue-500/5 overflow-hidden">
                {/* Form Header */}
                <div className="px-7 py-5 border-b border-slate-800/50 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    <Plus className="w-4 h-4 text-blue-400" />
                  </div>
                  <h3 className="text-base font-semibold tracking-tight text-white">
                    New Application
                  </h3>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="p-7 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Company Input */}
                    <div className="space-y-2">
                      <label htmlFor="company" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Company
                      </label>
                      <input
                        type="text"
                        id="company"
                        name="company"
                        value={formData.company}
                        onChange={handleInputChange}
                        required
                        placeholder="e.g. Google"
                        className="
                          w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600
                          bg-slate-950/50 border border-slate-800/80
                          focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/10
                          outline-none transition-all duration-300
                        "
                      />
                    </div>
                    {/* Role Input */}
                    <div className="space-y-2">
                      <label htmlFor="role" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Role
                      </label>
                      <input
                        type="text"
                        id="role"
                        name="role"
                        value={formData.role}
                        onChange={handleInputChange}
                        required
                        placeholder="e.g. Frontend Engineer"
                        className="
                          w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600
                          bg-slate-950/50 border border-slate-800/80
                          focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/10
                          outline-none transition-all duration-300
                        "
                      />
                    </div>
                  </div>
                  {/* Description Textarea */}
                  <div className="space-y-2">
                    <label htmlFor="description" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Description
                      <span className="text-slate-700 ml-1 normal-case tracking-normal">(optional)</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Brief details about the role, requirements, or notes..."
                      rows={3}
                      className="
                        w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600
                        bg-slate-950/50 border border-slate-800/80
                        focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/10
                        outline-none transition-all duration-300 resize-none
                      "
                    />
                  </div>
                  {/* Submit Button */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="
                        group inline-flex items-center gap-2.5 px-6 py-3 rounded-xl
                        bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold
                        shadow-lg shadow-blue-600/20
                        hover:shadow-xl hover:shadow-blue-600/30
                        hover:from-blue-500 hover:to-indigo-500
                        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg
                        transition-all duration-300 cursor-pointer
                        transform hover:-translate-y-0.5 active:translate-y-0
                      "
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          Add Application
                          <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </section>

              {/* ── Job Cards Grid ─────────────────────────────── */}
              <section>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    Recent Applications
                  </h3>
                </div>

                {isLoading ? (
                  /* Loading State */
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full border-2 border-slate-800" />
                      <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-blue-500 animate-spin" />
                    </div>
                    <p className="mt-5 text-sm text-slate-500">Loading applications...</p>
                  </div>
                ) : jobs.length === 0 ? (
                  /* Empty State */
                  <div className="text-center py-20 rounded-2xl bg-slate-900/30 border border-dashed border-slate-800/80 backdrop-blur-sm">
                    <div className="w-16 h-16 rounded-2xl bg-slate-800/50 flex items-center justify-center mx-auto mb-5 border border-slate-700/30">
                      <Building2 className="w-7 h-7 text-slate-600" />
                    </div>
                    <h4 className="text-lg font-semibold text-slate-400 mb-1.5">No applications yet</h4>
                    <p className="text-sm text-slate-600 max-w-sm mx-auto">
                      Add your first job application above to start tracking your career journey.
                    </p>
                  </div>
                ) : (
                  /* Job Cards */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {jobs.map((job, idx) => (
                      <div
                        key={job.id || idx}
                        className="
                          group relative flex flex-col p-6 rounded-2xl
                          bg-slate-900/50 backdrop-blur-xl
                          border border-slate-800/50
                          hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/5
                          transition-all duration-500 ease-out
                          transform hover:-translate-y-1
                        "
                      >
                        {/* Card Header: Avatar + Status */}
                        <div className="flex items-start justify-between mb-5">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/10 flex items-center justify-center text-lg font-bold text-blue-400 group-hover:scale-105 transition-transform duration-300">
                            {job.company ? job.company.charAt(0).toUpperCase() : '?'}
                          </div>

                          {/* Status Indicator — dynamic based on job.source */}
                          {job.source === 'linkedin_auto' ? (
                            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/15">
                              <div className="relative flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-blue-400" />
                                <div className="absolute w-2 h-2 rounded-full bg-blue-400 animate-glow-pulse" />
                              </div>
                              <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">
                                Scraped
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/15">
                              <div className="relative flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                                <div className="absolute w-2 h-2 rounded-full bg-emerald-400 animate-glow-pulse" />
                              </div>
                              <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                                Saved
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Body */}
                        <h4 className="text-base font-semibold text-white mb-1 line-clamp-1 tracking-tight group-hover:text-blue-300 transition-colors duration-300" title={job.role}>
                          {job.role}
                        </h4>
                        <p className="text-sm text-slate-500 font-medium mb-4 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-600" />
                          {job.company}
                        </p>
                        <p className="text-sm text-slate-500 leading-relaxed line-clamp-3 flex-1">
                          {job.description || 'No additional details provided.'}
                        </p>

                        {/* Hover glow — decorative bottom edge */}
                        <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-blue-500/0 to-transparent group-hover:via-blue-500/30 transition-all duration-500" />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
