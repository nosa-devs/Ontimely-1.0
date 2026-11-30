import { useEffect, useState } from 'react';
import { XIcon } from '@phosphor-icons/react';

function parseTimeFromDeadline(deadline) {
    if (!deadline || typeof deadline !== 'string') return null;
    const match = deadline.match(/(\d{1,2}):(\d{2})\s*(am|pm)/i);
    if (!match) return null;
    return {
        hours: String(Number(match[1])),
        minutes: String(Number(match[2])),
        period: match[3].toUpperCase()
    };
}

function AssignmentDetailsModal({
    onClose,
    onBack,
    onSubmit,
    assignmentData = {},
    headerTitle = 'New assignment'
}) {
    const [details, setDetails] = useState({
        gradePercentage: '',
        hours: '',
        minutes: '',
        period: 'AM',
        description: ''
    });

    useEffect(() => {
        const parsedTime = parseTimeFromDeadline(assignmentData?.deadline);
        const descriptionText = Array.isArray(assignmentData?.description)
            ? assignmentData.description.join('\n\n')
            : assignmentData?.description || '';

        setDetails({
            gradePercentage: assignmentData?.gradePercentage ?? '',
            hours: assignmentData?.hours ?? parsedTime?.hours ?? '',
            minutes: assignmentData?.minutes ?? parsedTime?.minutes ?? '',
            period: assignmentData?.period ?? parsedTime?.period ?? 'AM',
            description:
                descriptionText === 'No description provided.' ? '' : descriptionText
        });
    }, [assignmentData]);

    const updateField = (field, value) => {
        setDetails((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        onSubmit?.({
            ...assignmentData,
            ...details
        });
    };

    const isEditing = headerTitle.toLowerCase().includes('edit');

    return (
        <div className="new-assignment-overlay" onClick={onClose}>
            <section
                className="new-assignment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assignment-details-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-progress">
                    <div className="progress-indicator"></div>
                    <div className="progress-indicator active"></div>
                </div>

                <div className="modal-header">
                    <h2 id="assignment-details-title">{headerTitle}</h2>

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
                        <label htmlFor="grade-percentage">
                            Percentage of overall grade
                        </label>

                        <input
                            id="grade-percentage"
                            type="number"
                            min="0"
                            max="100"
                            placeholder="20%"
                            value={details.gradePercentage}
                            onChange={(e) => updateField('gradePercentage', e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Due time</label>

                        <div className="date-inputs">
                            <input
                                type="number"
                                min="1"
                                max="12"
                                step="1"
                                placeholder="Hours"
                                aria-label="Due time hours"
                                value={details.hours}
                                onChange={(e) => updateField('hours', e.target.value)}
                            />

                            <input
                                type="number"
                                min="0"
                                max="59"
                                step="1"
                                placeholder="Minutes"
                                aria-label="Due time minutes"
                                value={details.minutes}
                                onChange={(e) => updateField('minutes', e.target.value)}
                            />

                            <div className="ampm-selector">
                                <label>
                                    <input
                                        type="radio"
                                        name="ampm"
                                        value="AM"
                                        checked={details.period === 'AM'}
                                        onChange={(e) => updateField('period', e.target.value)}
                                    />
                                    AM
                                </label>

                                <label>
                                    <input
                                        type="radio"
                                        name="ampm"
                                        value="PM"
                                        checked={details.period === 'PM'}
                                        onChange={(e) => updateField('period', e.target.value)}
                                    />
                                    PM
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="form-field">
                        <label htmlFor="assignment-description">
                            Description
                        </label>

                        <textarea
                            id="assignment-description"
                            placeholder="Describe the assignment"
                            maxLength={200}
                            value={details.description}
                            onChange={(e) => updateField('description', e.target.value)}
                        />

                        <span className="character-count">
                            {details.description.length}/200
                        </span>
                    </div>

                    <div className="modal-actions">
                        <button
                            type="button"
                            className="btn btn-secondary btn-md"
                            onClick={onBack}
                        >
                            Back
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary btn-md"
                        >
                            {isEditing ? 'Save' : 'Create'}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default AssignmentDetailsModal;