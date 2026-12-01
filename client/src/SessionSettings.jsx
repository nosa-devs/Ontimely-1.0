import { useEffect, useState } from 'react';
import { ArrowLeftIcon, CaretDownIcon } from '@phosphor-icons/react';

const YEAR_OPTIONS = ['100', '200', '300', '400', '500', '600', '700', '800'];

function SessionSettings({
  initialYear = '100',
  initialSemester = 'Second',
  onBack,
  onSave,
  saving = false,
  error = ''
}) {
  const [year, setYear] = useState(
    YEAR_OPTIONS.includes(String(initialYear)) ? String(initialYear) : '100'
  );
  const [semester, setSemester] = useState(initialSemester || 'Second');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    const nextYear = String(initialYear);
    setYear(YEAR_OPTIONS.includes(nextYear) ? nextYear : '100');
  }, [initialYear]);

  useEffect(() => {
    if (initialSemester) {
      setSemester(initialSemester);
    }
  }, [initialSemester]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedNotice('');
    const result = await onSave?.({ year, semester });
    if (result?.ok) {
      setSavedNotice('Session updated');
    }
  };

  return (
    <div className="app settings-app session-settings-app">
      <form className="session-settings-container" onSubmit={handleSubmit}>
        <div className="session-settings-header">
          <button
            type="button"
            className="btn btn-ghost icon icon-sm"
            aria-label="Back to settings"
            onClick={() => onBack?.()}
            disabled={saving}
          >
            <ArrowLeftIcon size={20} />
          </button>
          <h2>Current Session</h2>
        </div>

        <div className="session-settings-fields">
          <div className="session-settings-field">
            <label htmlFor="session-settings-year">Year</label>
            <div className="session-settings-select-wrap">
              <select
                id="session-settings-year"
                className="session-settings-select"
                value={year}
                onChange={(e) => {
                  setSavedNotice('');
                  setYear(e.target.value);
                }}
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <CaretDownIcon
                size={18}
                className="session-settings-caret"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="session-settings-field">
            <label htmlFor="session-settings-semester">Semester</label>
            <div className="session-settings-select-wrap">
              <select
                id="session-settings-semester"
                className="session-settings-select"
                value={semester}
                onChange={(e) => {
                  setSavedNotice('');
                  setSemester(e.target.value);
                }}
              >
                <option value="First">First</option>
                <option value="Second">Second</option>
              </select>
              <CaretDownIcon
                size={18}
                className="session-settings-caret"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}
        {!error && savedNotice && (
          <p className="session-settings-status">{savedNotice}</p>
        )}

        <button
          type="submit"
          className="session-settings-submit"
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Change'}
        </button>
      </form>
    </div>
  );
}

export default SessionSettings;