
import { useState } from 'react';
import { XIcon, CaretDownIcon } from '@phosphor-icons/react';

function NewAssignmentModal({ onClose, onContinue }) {
    const [formData, setFormData] = useState({
        title: '',
        course: '',
        month: '',
        date: ''
    });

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

    const months = [
        'January', 'February', 'March',
        'April', 'May', 'June',
        'July', 'August', 'September',
        'October', 'November', 'December'
    ];

    return (
        <div className="new-assignment-overlay" onClick={onClose}>
            <section
                className="new-assignment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assignment-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Progress indicators */}
                <div className="modal-progress">
                    <div className="progress-indicator active"></div>
                    <div className="progress-indicator"></div>
                </div>

                {/* Header */}
                <div className="modal-header">
                    <h2 id="assignment-modal-title">New assignment</h2>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        <XIcon size={24} />
                    </button>
                </div>

                {/* Form */}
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

                                    {months.map((month) => (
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