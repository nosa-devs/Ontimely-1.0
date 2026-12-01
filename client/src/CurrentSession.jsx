import { useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';

const YEAR_OPTIONS = ['100', '200', '300', '400', '500', '600', '700', '800'];

function CurrentSession({
  initialYear = '100',
  initialSemester = 'Second',
  onBack,
  onContinue,
  onSkip,
  saving = false,
  error = ''
}) {
  const [year, setYear] = useState(
    YEAR_OPTIONS.includes(String(initialYear)) ? String(initialYear) : '100'
  );
  const [semester, setSemester] = useState(initialSemester || 'Second');

  const handleSubmit = (e) => {
    e.preventDefault();
    onContinue?.({
      year,
      semester
    });
  };

  return (
    <div className="app auth-app onboarding-app">
      <form className="onboarding-container" onSubmit={handleSubmit}>
        <div className="session-header">
          <div className="session-header-left">
            <button
              type="button"
              className="btn icon icon-md btn-ghost"
              onClick={() => onBack?.()}
              aria-label="Back to add courses"
              disabled={saving}
            >
              <ArrowLeftIcon size={20} />
            </button>
            <h2>Current Session</h2>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onSkip?.()}
            disabled={saving}
          >
            Skip
          </button>
        </div>

        <div className="session-fields">
          <div className="session-field">
            <label htmlFor="session-year">Year</label>
            <select
              id="session-year"
              className="session-pill-select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="session-field">
            <label htmlFor="session-semester">Semester</label>
            <select
              id="session-semester"
              className="session-pill-select"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="First">First</option>
              <option value="Second">Second</option>
            </select>
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button
          type="submit"
          className="btn btn-primary btn-md session-continue-btn"
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </form>
    </div>
  );
}

export default CurrentSession;