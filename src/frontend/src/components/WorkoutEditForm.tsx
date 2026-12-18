import React, {useEffect, useState} from 'react';
import {useNavigate} from 'react-router';
import "../../styles/common.scss"
import axios from "axios";

import {
    ButtonBackToWorkouts,
    ButtonHome,
    ErrorCard,
    LoadingSpinner,
    PageContainer
} from "./utilComponents.tsx";
import {deleteWorkout, WorkoutArm, type WorkoutSchema} from "./workout-commons.ts";
import {config} from "../config.ts";


export function WorkoutEditForm({workoutId, navigateCancel, navigateDelete, navigateSave}: {
    workoutId: string,
    navigateCancel: string | null,
    navigateDelete : string,
    navigateSave: string
}): React.JSX.Element {
    const navigate = useNavigate();

    const [workout, setWorkout] = useState<WorkoutSchema | null>(null);

    const [workoutArm, setWorkoutArm] = useState<WorkoutArm>(WorkoutArm.BOTH);
    const [gripType, setGripType] = useState<string>('');
    const [edgeSize, setEdgeSize] = useState<number | null>(null);
    const [notes, setNotes] = useState<string>('');

    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        axios.get<WorkoutSchema>(`${config.apiEndpoint}/workouts/${workoutId}`)
            .then(r => {
                const w = r.data;
                setWorkout(w);
                setWorkoutArm(w.workout_arm);
                setGripType(w.grip_type ?? '');
                setEdgeSize(w.edge_size);
                setNotes(w.notes ?? '');
            })
            .catch(e => {
                setError(e.response?.data?.detail || e.message || "Failed to load workout.");
            })
            .finally(() => setLoading(false));
    }, [workoutId]);


    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!workout) return;

        const payload: WorkoutSchema = {
            ...workout,
            workout_arm: workoutArm,
            grip_type: gripType.trim(),
            edge_size: edgeSize,
            notes: notes,
        };

        setSaving(true);
        setSubmitError(null);

        axios.put<WorkoutSchema>(
            `${config.apiEndpoint}/workouts/${workout.workout_id}`,
            payload,
            {headers: {"Content-Type": "application/json"}},
        )
            .then(() => navigate(navigateSave))
            .catch(e => {
                setSubmitError(e.response?.data?.detail || e.message || "Could not save changes.");
                setSaving(false);
            });
    };

    const handleDeleteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        setDeleting(true)
        deleteWorkout(workoutId)
            .then(() => {
                navigate(navigateDelete);
            })
            .catch(_ => {
                setDeleting(false)
            })
    }

    const formDisabled = saving || deleting

    if (loading) {
        return (
            <PageContainer>
                <ButtonHome/>
                <ButtonBackToWorkouts/>
                <LoadingSpinner/>
            </PageContainer>
        );
    }

    if (error || !workout) {
        return (
            <PageContainer>
                <ButtonHome/>
                <ButtonBackToWorkouts/>
                <ErrorCard title="Failed to load workout" error={error || "Could not retrieve data."}/>
            </PageContainer>
        );
    }

    return (
        <div className="container-md py-4" style={{maxWidth: '700px'}}>
            <div className="mb-4">
                <h1 className="h3 fw-bold m-0">Edit workout</h1>
                <div className="font-monospace small">ID: {workout.workout_id}</div>
                <div className="font-monospace small">
                    Type: {workout.workout_type.replaceAll("_", " ")}
                </div>
                <div className="font-monospace small">
                    Recorded: {new Date(workout.timestamp).toLocaleString()}
                </div>
            </div>

            <form onSubmit={handleSubmit} className="card p-4 shadow border-0" style={{borderRadius: '1rem'}}>
                <div className="mb-3">
                    <label htmlFor="workoutArm" className="form-label fw-semibold">Worked arm</label>
                    <select
                        id="workoutArm"
                        className="form-select"
                        value={workoutArm}
                        onChange={(e) => setWorkoutArm(e.target.value as WorkoutArm)}
                        disabled={formDisabled}
                    >
                        {Object.values(WorkoutArm).map(arm => (
                            <option key={arm} value={arm} className="text-capitalize">{arm}</option>
                        ))}
                    </select>
                </div>

                <div className="mb-3">
                    <label htmlFor="gripType" className="form-label fw-semibold">Grip type</label>
                    <input
                        id="gripType"
                        type="text"
                        className="form-control"
                        value={gripType}
                        onChange={(e) => setGripType(e.target.value)}
                        disabled={formDisabled}
                        required
                    />
                </div>

                <div className="mb-3">
                    <label htmlFor="edgeSize" className="form-label fw-semibold">Edge size (mm)</label>
                    <input
                        id="edgeSize"
                        type="number"
                        min="0"
                        step="any"
                        className={`form-control`}
                        value={edgeSize == null ? '' : edgeSize}
                        onChange={(e) => setEdgeSize(e.target.value == '' ? null : Number(e.target.value))}
                        disabled={formDisabled}
                    />
                    <div className="invalid-feedback">Edge size must be a positive number.</div>
                </div>

                <div className="mb-4">
                    <label htmlFor="notes" className="form-label fw-semibold">Custom notes</label>
                    <textarea
                        id="notes"
                        className="form-control"
                        rows={4}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        disabled={formDisabled}
                    />
                </div>

                {submitError && (
                    <div className="alert alert-danger" role="alert">{submitError}</div>
                )}

                <div className="d-flex justify-content-end gap-2">
                    {navigateCancel != null && <button
                        type="button"
                        className="btn btn-outline-secondary rounded-pill px-4"
                        onClick={() => navigate(navigateCancel)}
                        disabled={formDisabled}
                    >
                        Cancel
                    </button>}
                    <button
                        type="button"
                        className="btn btn-danger rounded-pill px-4"
                        onClick={handleDeleteClick}
                        disabled={formDisabled}
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary rounded-pill px-4"
                        disabled={formDisabled || gripType.trim() === ''}
                    >
                        {saving ? "Saving..." : "Save"}
                    </button>
                </div>
            </form>
        </div>
    );
}
