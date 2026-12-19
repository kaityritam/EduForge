import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Icon, INPUT, BTN_PRIMARY } from './ui';

const DIFFICULTY_STYLES = {
  Beginner: 'bg-emerald-50 text-emerald-700',
  Intermediate: 'bg-electric-soft text-electric',
  Advanced: 'bg-coral-soft text-coral',
};

const CourseSelection = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const categories = [
    { id: 1, name: 'Programming Languages', icon: '💻' },
    { id: 2, name: 'Data Structures & Algorithms', icon: '📊' },
    { id: 3, name: 'Machine Learning & AI', icon: '🤖' },
    { id: 4, name: 'Web Development', icon: '🌐' },
    { id: 5, name: 'Database Systems', icon: '🗄️' },
    { id: 6, name: 'DevOps & Cloud', icon: '☁️' },
    { id: 7, name: 'App Development', icon: '📱' },
    { id: 8, name: 'Cybersecurity', icon: '🔒' },
  ];

  const courses = [
    { id: 1, category_id: 2, name: 'DSA in C++', description: 'Complete DSA course in C++', difficulty: 'Beginner', duration_hours: 40 },
    { id: 2, category_id: 2, name: 'DSA in Python', description: 'Complete DSA course in Python', difficulty: 'Beginner', duration_hours: 35 },
    { id: 3, category_id: 2, name: 'Advanced DSA', description: 'Advanced algorithms and data structures', difficulty: 'Advanced', duration_hours: 50 },
    { id: 4, category_id: 1, name: 'Python Programming', description: 'Learn Python from scratch', difficulty: 'Beginner', duration_hours: 30 },
    { id: 5, category_id: 1, name: 'Java Programming', description: 'Complete Java course', difficulty: 'Intermediate', duration_hours: 35 },
    { id: 6, category_id: 1, name: 'C++ Programming', description: 'Master C++ programming', difficulty: 'Intermediate', duration_hours: 30 },
    { id: 7, category_id: 3, name: 'Machine Learning Basics', description: 'Introduction to ML algorithms', difficulty: 'Intermediate', duration_hours: 45 },
    { id: 8, category_id: 3, name: 'Deep Learning', description: 'Neural networks, CNN, RNN', difficulty: 'Advanced', duration_hours: 50 },
  ];

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          course.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? course.category_id === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  // Catalog click -> go to setup page in catalog mode.
  const handleCourseSelect = (course) => {
    navigate('/custom-course', {
      state: {
        mode: 'catalog',
        course: {
          id: course.id,
          name: course.name,
          description: course.description,
          difficulty: course.difficulty,
          duration_hours: course.duration_hours,
        },
      },
    });
  };

  // Prompt flow -> go to setup page in prompt mode.
  const handlePromptSubmit = () => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 5) return;
    navigate('/custom-course', {
      state: { mode: 'prompt', initialPrompt: trimmed },
    });
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handlePromptSubmit();
    }
  };

  const showPromptBanner = searchTerm.trim().length >= 5;
  const displayName = user?.full_name || 'Student';

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <h1 className="flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-white shadow-cta">
              <Icon name="bolt" />
            </span>
            Choose Your Learning Path
          </h1>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-bold text-ink-soft sm:inline">{displayName}</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-sm font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="rounded-full bg-electric-soft px-3 py-1.5 text-xs font-bold text-electric">
              Free Plan
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Search */}
        <div className="relative">
          <Icon
            name="search"
            className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search courses, or type any goal and press Enter to create a custom AI path..."
            aria-label="Search courses or describe a goal"
            className={`${INPUT} rounded-full py-4 pl-14 pr-5 shadow-card`}
          />
        </div>

        {/* Custom prompt banner — appears once the user types something. */}
        {showPromptBanner && (
          <div className="mt-4 flex animate-pop-in flex-wrap items-center justify-between gap-4 rounded-3xl border border-coral/20 bg-coral-soft p-4 sm:p-5">
            <div className="flex min-w-[240px] flex-1 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white text-coral shadow-card">
                <Icon name="sparkles" />
              </span>
              <p className="text-sm text-ink-soft">
                Can't find your exact topic? Create a <strong className="text-ink">Custom AI Roadmap</strong> for
                "{searchTerm.trim().slice(0, 60)}{searchTerm.trim().length > 60 ? '…' : ''}"
              </p>
            </div>
            <button type="button" onClick={handlePromptSubmit} className={`${BTN_PRIMARY} !px-5 !py-2.5 !text-sm`}>
              Create Custom Path
              <Icon name="arrowRight" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </div>
        )}

        {/* Categories */}
        <h2 className="mb-3 mt-10 font-display text-xl font-extrabold tracking-tight text-ink">Categories</h2>
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            aria-pressed={selectedCategory === null}
            className={`rounded-full border px-5 py-2.5 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
              selectedCategory === null
                ? 'border-ink bg-ink text-white shadow-card'
                : 'border-black/[0.08] bg-white text-ink-soft hover:shadow-card'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`rounded-full border px-5 py-2.5 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                selectedCategory === cat.id
                  ? 'border-ink bg-ink text-white shadow-card'
                  : 'border-black/[0.08] bg-white text-ink-soft hover:shadow-card'
              }`}
            >
              {cat.icon} {cat.name}
            </button>
          ))}
        </div>

        {/* Course grid */}
        {filteredCourses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-16 text-center">
            <p className="mx-auto max-w-md text-ink-muted">
              No matching catalog courses. You can still create a custom AI roadmap for your goal.
            </p>
            {searchTerm.trim().length >= 5 && (
              <button type="button" onClick={handlePromptSubmit} className={`${BTN_PRIMARY} mt-6`}>
                <Icon name="sparkles" className="h-5 w-5" />
                Create Custom AI Roadmap
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course, i) => (
              <button
                key={course.id}
                type="button"
                onClick={() => handleCourseSelect(course)}
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                className="group flex h-full animate-fade-up flex-col rounded-3xl border border-black/[0.06] bg-white p-6 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift focus:outline-none focus-visible:ring-4 focus-visible:ring-coral/30"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      DIFFICULTY_STYLES[course.difficulty] || 'bg-surface text-ink-muted'
                    }`}
                  >
                    {course.difficulty}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                    <Icon name="clock" className="h-4 w-4" />
                    {course.duration_hours}h
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                  {course.name}
                </h3>
                <p className="mt-2 flex-1 leading-relaxed text-ink-muted">{course.description}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-coral">
                  Set up this course
                  <Icon name="arrowRight" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default CourseSelection;