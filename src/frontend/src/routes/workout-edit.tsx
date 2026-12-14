import React, {useEffect, useState} from 'react';
import {useNavigate, useParams} from 'react-router';
import "../../styles/common.scss"
import axios from "axios";

import {
    ButtonBackToWorkouts,
    ButtonHome,
    ErrorCard,
    LoadingSpinner,
    PageContainer
} from "../components/utilComponents.tsx";
import {type WorkoutSchema, WorkoutArm} from "../components/workout-commons.ts";
import {config} from "../config.ts";


export default function WorkoutEdit(): React.JSX.Element {
    const {workoutId} = useParams<{ workoutId: string }>();
    const navigate = useNavigate();

    const [workout, setWorkout] = useState<WorkoutSchema | null>(null);

    // form state (edge size is kept as a string so the input can be empty)
    const [workoutArm, setWorkoutArm] = useState<WorkoutArm>(WorkoutArm.BOTH);
    const [gripType, setGripType] = useState<string>('');
    const [edgeSize, setEdgeSize] = useState<string>('');
    const [notes, setNotes] = useState<string>('');

    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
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
                setEdgeSize(w.edge_size != null ? String(w.edge_size) : '');
                setNotes(w.notes ?? '');
            })
            .catch(e => {
                setError(e.response?.data?.detail || e.message || "Failed to load workout.");
            })
            .finally(() => setLoading(false));
    }, [workoutId]);

    const edgeSizeInvalid = edgeSize.trim() !== '' && (isNaN(Number(edgeSize)) || Number(edgeSize) <= 0);

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!workout || edgeSizeInvalid) return;

        const payload: WorkoutSchema = {
            ...workout,
            workout_arm: workoutArm,
            grip_type: gripType.trim(),
            edge_size: edgeSize.trim() === '' ? null : Number(edgeSize),
            notes: notes,
        };

        setSaving(true);
        setSubmitError(null);

        axios.put<WorkoutSchema>(
            `${config.apiEndpoint}/workouts/${workout.workout_id}`,
            payload,
            {headers: {"Content-Type": "application/json"}},
        )
            .then(() => navigate(`/workout-results/${workout.workout_id}`))
            .catch(e => {
                setSubmitError(e.response?.data?.detail || e.message || "Could not save changes.");
                setSaving(false);
            });
    };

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
        <PageContainer>
            <ButtonHome/>
            <ButtonBackToWorkouts/>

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
                            disabled={saving}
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
                            disabled={saving}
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
                            className={`form-control ${edgeSizeInvalid ? 'is-invalid' : ''}`}
                            value={edgeSize}
                            onChange={(e) => setEdgeSize(e.target.value)}
                            disabled={saving}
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
                            disabled={saving}
                        />
                    </div>

                    {submitError && (
                        <div className="alert alert-danger" role="alert">{submitError}</div>
                    )}

                    <div className="d-flex justify-content-end gap-2">
                        <button
                            type="button"
                            className="btn btn-outline-secondary rounded-pill px-4"
                            onClick={() => navigate(`/workout-results/${workout.workout_id}`)}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary rounded-pill px-4"
                            disabled={saving || edgeSizeInvalid || gripType.trim() === ''}
                        >
                            {saving ? "Saving..." : "Save changes"}
                        </button>
                    </div>
                </form>
            </div>
        </PageContainer>
    );
}
