import React, { useState, useMemo } from 'react';
import {
  surplusCourses,
  heroSustainableKitchenImg
} from '../data/surplusData';
import { COURSE_TOTAL_VIDEO_LABEL } from '../data/examStatusUtils';
import { formatClockDuration } from '../data/udemyCourseStructure';
import { getActiveResumeBookmark, setAutoResumePreference } from '../utils/playbackProgress';
import {
  Play,
  Clock,
  BookOpen,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  FlaskConical,
  ExternalLink
} from 'lucide-react';

interface SurplusCoursesViewProps {
  onOpenCourse: (courseId: string) => void;
  onOpenQuizModal?: () => void;
  searchQuery: string;
  learnerEmail?: string;
}

export const SurplusCoursesView: React.FC<SurplusCoursesViewProps> = ({
  onOpenCourse,
  searchQuery,
  learnerEmail,
}) => {
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>('food-waste-prevention-chefs');
  const resumeSnapshot = useMemo(() => getActiveResumeBookmark(learnerEmail), [learnerEmail]);
  const [autoResume, setAutoResume] = useState<boolean>(resumeSnapshot.session.autoResumeEnabled);
  const savedBookmark = resumeSnapshot.bookmark;

  const featuredCourse = surplusCourses.find((c) => c.isMasterCourse) || surplusCourses[0];

  const toggleExpand = (courseId: string) => {
    setExpandedCourseId(expandedCourseId === courseId ? null : courseId);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded">
              Zero Waste Kitchen Curriculum
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Certified Level 7
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Zero Waste Kitchen Courses &amp; Modules
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Built specifically for working chefs — short 2–3 minute no-fluff micro-lessons, interactive kitchen calls, and zero boring lectures from 252 issues of &ldquo;The Zero Waste Kitchen&rdquo; by Dr. Chef Supritam Basu, PhD.
          </p>
        </div>
      </div>

      {/* Continue Where You Left Off Card */}
      {savedBookmark && savedBookmark.currentTimeSeconds > 1 && (
        <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded">
                <Clock className="w-3 h-3" />
                <span>Saved Spot · {formatClockDuration(savedBookmark.currentTimeSeconds)}</span>
              </span>
              <span className="text-[11px] text-slate-400 truncate">{savedBookmark.sectionTitle}</span>
            </div>
            <h3 className="font-bold text-sm sm:text-base text-white truncate">
              {savedBookmark.lectureTitle}
            </h3>
            <label className="inline-flex items-center gap-2 pt-0.5 text-[11px] text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoResume}
                onChange={(e) => {
                  const next = e.target.checked;
                  setAutoResume(next);
                  setAutoResumePreference(learnerEmail, next);
                }}
                className="accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Automatically resume where I left off on sign-in or reopen</span>
            </label>
          </div>
          <button
            onClick={() => onOpenCourse(resumeSnapshot.session.courseId || featuredCourse.id)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors shrink-0 shadow-md cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Resume from {formatClockDuration(savedBookmark.currentTimeSeconds)}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Culinary Courses Sister Platform Callout */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
              Looking for Classical Technique & Culinary Science?
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Explore our sister platform <strong>Foundations of Food</strong> for knife skills, stocks, mother sauces, and butchery.
            </p>
          </div>
        </div>
        <a
          href="https://culinary.zerowastz.co/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors shrink-0 shadow-xs"
        >
          <span>Open Culinary Courses</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Featured Master Course Hero Card */}
      {featuredCourse && (!searchQuery || featuredCourse.title.toLowerCase().includes(searchQuery.toLowerCase())) && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            {/* Media Banner */}
            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[300px] bg-slate-900">
              <img
                src={featuredCourse.coverImage}
                alt={featuredCourse.title}
                className="w-full h-full object-cover opacity-90 transition-opacity duration-300"
                decoding="async"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== heroSustainableKitchenImg) {
                    target.src = heroSustainableKitchenImg;
                  } else {
                    target.style.display = 'none';
                  }
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
              
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="bg-blue-600 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-md tracking-wide uppercase shadow-xs">
                  {featuredCourse.badge}
                </span>
                <span className="bg-slate-900/80 text-white text-[11px] font-medium px-2.5 py-1 rounded-md backdrop-blur-xs flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {featuredCourse.duration}
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-xs text-blue-200 font-bold">{featuredCourse.instructor}, {featuredCourse.instructorCredentials}</p>
                <p className="text-sm font-semibold text-white drop-shadow-xs">12 Sections · 96 Bite-Sized 2–3 Min Lessons · Interactive Drills</p>
              </div>
            </div>

            {/* Course Content Details */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-blue-700 mb-2">
                  <Sparkles className="w-4 h-4" />
                  <span>The Flagship Masterclass Diploma</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                  {featuredCourse.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  {featuredCourse.subtitle}
                </p>

                {/* Progress bar */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs mb-1.5 font-medium text-slate-600">
                    <span>Diploma Progress</span>
                    <span className="font-bold text-blue-600">{featuredCourse.progressPercent}% Completed</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${featuredCourse.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => toggleExpand(featuredCourse.id)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{expandedCourseId === featuredCourse.id ? 'Hide Modules' : 'Preview 12 Modules'}</span>
                  {expandedCourseId === featuredCourse.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => onOpenCourse(featuredCourse.id)}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm hover:shadow transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Open Full Course Player</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Expanded 12 Modules preview within Master course */}
          {expandedCourseId === featuredCourse.id && (
            <div className="border-t border-slate-200 bg-slate-50/70 p-6 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                  12 Curriculum Sections · 96 Bite-Sized Micro-Lessons (2–3 Min Avg)
                </h4>
                <span className="text-xs font-mono tabular-nums text-slate-500">{COURSE_TOTAL_VIDEO_LABEL}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {featuredCourse.lessons?.map((mod, mIdx) => (
                  <div
                    key={mod.id}
                    onClick={() => onOpenCourse(featuredCourse.id)}
                    className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-2xs transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        Module {mIdx + 1 < 10 ? `0${mIdx + 1}` : mIdx + 1}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{mod.duration}</span>
                    </div>

                    <h5 className="font-bold text-slate-900 text-xs leading-snug line-clamp-1">
                      {mod.title.replace(/^Module \d+:\s*/, '')}
                    </h5>

                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {mod.description}
                    </p>

                    {mod.scientificConcept && (
                      <div className="text-[10px] text-slate-600 pt-1 flex items-center gap-1 text-slate-700">
                        <FlaskConical className="w-3 h-3 text-indigo-500 shrink-0" />
                        <span className="truncate font-mono">{mod.scientificConcept}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
