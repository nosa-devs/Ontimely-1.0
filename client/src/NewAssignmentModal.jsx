import { useEffect, useState } from 'react';
import { XIcon, CaretDownIcon } from '@phosphor-icons/react';

const MONTHS = [
    'January', 'February', 'March',
    'April', 'May', 'June',
    'July', 'August', 'September',
    'October', 'November', 'December'
];

const ABBR_TO_MONTH = {
    Jan: 'January',
    Feb: 'February',
    Mar: 'March',
    Apr: 'April',
    May: 'May',
    Jun: 'June',
    Jul: 'July',
    Aug: 'August',
    Sep: 'September',
    Oct: 'October',
    Nov: 'November',
    Dec: 'December'
};

function parseDeadlineParts(deadline) {
    if (!deadline || typeof deadline !== 'string') return { month: '', date: '' };
    const match = deadline.trim().match(/^([A-Za-z]+)\s+(\d{1,2})/);
    if (!match) return { month: '', date: '' };

    const rawMonth = match[1];
    const resolvedMonth =
        ABBR_TO_MONTH[rawMonth] ||
        MONTHS.find((m) => m.toLowerCase() === rawMonth.toLowerCase()) ||
        '';

    return {
        month: resolvedMonth,
        date: String(Number(match[2]))
    };
}

function NewAssignmentModal({
    onClose,
    onContinue,
    initialData = {},
    headerTitle = 'New assignment'
}) {
    const [formData, setFormData] = useState({
        title: '',
        course: '',
        month: '',
        date: ''
    });

    useEffect(() => {
        const parsed = parseDeadlineParts(initialData?.deadline);
        setFormData({
            title: initialData?.title ?? '',
            course: initialData?.course ?? '',
            month: initialData?.month ?? parsed.month,
            date: initialData?.date ?? parsed.date
        });
    }, [initialData]);

    const updateField = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onContinue?.(formData);
    };

    return (
        <div className="new-assignment-overlay" onClick={onClose}>
            <section
                className="new-assignment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assignment-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-progress">
                    <div className="progress-indicator active"></div>
                    <div className="progress-indicator"></div>
                </div>

                <div className="modal-header">
                    <h2 id="assignment-modal-title">{headerTitle}</h2>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        <XIcon size={24} />
                    </button>
                </div>

                <form className="assignment-form" onSubmit={handleSubmit}>
                    <div className="form-field">
                        <label htmlFor="assignment-title">
                            Assignment Title
                        </label>

                        <input
                            id="assignment-title"
                            type="text"
                            placeholder="integrals 1"
                            value={formData.title}
                            onChange={(e) => updateField('title', e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="assignment-course">
                            Course
                        </label>

                        <div className="select-wrapper">
                            <select
                                id="assignment-course"
                                value={formData.course}
                                onChange={(e) => updateField('course', e.target.value)}
                                required
                            >
                                <option value="" disabled>
                                    MAT101
                                </option>
                                <option value="MAT101">MAT101</option>
                                <option value="PHY101">PHY101</option>
                                <option value="CSC101">CSC101</option>
                            </select>

                            <CaretDownIcon size={20} />
                        </div>
                    </div>

                    <div className="form-field">
                        <label>Due date</label>

                        <div className="date-inputs">
                            <div className="select-wrapper">
                                <select
                                    aria-label="Due month"
                                    value={formData.month}
                                    onChange={(e) => updateField('month', e.target.value)}
                                    required
                                >
                                    <option value="" disabled>
                                        November
                                    </option>

                                    {MONTHS.map((month) => (
                                        <option key={month} value={month}>
                                            {month}
                                        </option>
                                    ))}
                                </select>

                                <CaretDownIcon size={16} />
                            </div>

                            <input
                                type="number"
                                min="1"
                                max="31"
                                placeholder="24"
                                aria-label="Due date"
                                value={formData.date}
                                onChange={(e) => updateField('date', e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-md modal-action"
                    >
                        Continue
                    </button>
                </form>
            </section>
        </div>
    );
}

export default NewAssignmentModal;