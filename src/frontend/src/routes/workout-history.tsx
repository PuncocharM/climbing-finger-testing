import React, {useEffect, useMemo, useState} from 'react';
import {useNavigate} from 'react-router';
import "../../styles/common.scss"
import axios from "axios";
import {type WorkoutSchema, WorkoutType} from "../components/workout-commons.ts";
import {config} from "../config.ts";
import {ButtonHome, ErrorCard, LoadingSpinner, PageContainer} from "../components/utilComponents.tsx";
import {TestResultsCriticalForce, TestResultsPeakForce} from "../components/TestResults.tsx";

type WorkoutWithDate = WorkoutSchema & { date: Date }

enum All {
    ALL = "ALL"
}

type WorkoutTypeOrAll = WorkoutType | All

export default function WorkoutHistory(): React.JSX.Element {
    const navigate = useNavigate();

    const [workouts, setWorkouts] = useState<WorkoutWithDate[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const [displayMode, setDisplayMode] = useState<WorkoutTypeOrAll>(All.ALL);


    function fetchPastWorkouts() {
        setLoading(true);
        setError(null);
        axios.get<WorkoutSchema[]>(config.apiEndpoint + "/workouts")
            .then(r => {
                setWorkouts((r.data
                    .map(w => {
                        return {...w, date: new Date(w.timestamp)}
                    }) as WorkoutWithDate[])
                    .sort((a, b) => b.date.getTime() - a.date.getTime())
                );
            })
            .catch((e) => {
                setError(e.message || "Failed fetch past workouts.");
            })
            .finally(() => setLoading(false));
    }

    useEffect(() => {
        fetchPastWorkouts();
    }, []);

    const handleWorkoutDeletion = async (e: React.MouseEvent, workoutId: string) => {
        e.stopPropagation();

        const confirmed = window.confirm(`Are you sure you want to permanently delete workout record ${workoutId}? This operation cannot be undone.`);
        if (!confirmed) return;

        axios.delete(`${config.apiEndpoint}/workouts/${workoutId}`)
            .then(() => {
                fetchPastWorkouts()
            })
            .catch(r => {
                alert(`Deletion failure: ${r.message || "Could not complete operation."}`);
            })
    };

    const formatDisplayDate = (date: Date): string => {
        return date.toLocaleString('cs-CZ', {
            year: 'numeric', month: 'numeric', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    const handleDisplayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDisplayMode(e.currentTarget.value as WorkoutTypeOrAll);
    }

    const filteredWorkouts = useMemo(() => {
        if (displayMode == All.ALL) {
            return workouts
        } else {
            return workouts.filter(w => w.workout_type == displayMode)
        }
    }, [workouts, displayMode])


    if (loading) {
        return (
            <PageContainer>
                <ButtonHome/>
                <LoadingSpinner/>
            </PageContainer>
        );
    }

    if (error) {
        return (
            <PageContainer>
                <ButtonHome/>
                <ErrorCard title="History Fetch Error" error={error}/>
            </PageContainer>
        );
    }

    return (
        <PageContainer>
            <ButtonHome/>

            <div className="container-md py-4" style={{maxWidth: '950px'}}>

                <div
                    className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
                    <h1 className="h3 fw-bold text-light m-0">Workout Log History</h1>
                </div>

                <div className="mb-3">
                    <div className="btn-group">
                        {[...Object.values(All), ...Object.values(WorkoutType)].map(v => {
                            const vDisp = v.replaceAll("_", " ")
                            const id = "displayMode-" + v;

                            return (<>
                                <input type="radio" className="btn-check" name="displayMode" id={id} value={v}
                                       autoComplete="off" defaultChecked={displayMode == v}
                                       onChange={handleDisplayChange}/>
                                <label className="btn btn-outline-secondary" htmlFor={id}>{vDisp}</label>
                            </>)
                        })}
                    </div>
                </div>

                {filteredWorkouts.length === 0 ? (
                    <div className="card bg-dark-subtle border-secondary p-5 text-center rounded-4">
                        <span className="fs-2 mb-2 d-block">📂</span>
                        <h2 className="h5 fw-bold text-muted">No Workout History Profiles Found</h2>
                        <p className="small text-muted mb-4">No entries match your criteria.</p>
                    </div>
                ) : (
                    <div className="card bg-secondary bg-gradient border-secondary shadow-lg overflow-hidden"
                         style={{borderRadius: '1rem'}}>
                        <div className="table-responsive">
                            <table className="table table-dark table-hover align-middle mb-0">
                                <thead className="table-light text-uppercase tracking-wider small">
                                <tr>
                                    <th className="ps-4 py-3">Date & Time</th>
                                    {displayMode == All.ALL && <th className="py-3 text-center">Workout type</th>}
                                    <th className="py-3 text-center">Worked arm</th>
                                    <th className="py-3 text-center">Grip type</th>
                                    <th className="py-3 text-center">Edge size</th>
                                    <th className="py-3 text-center">Results</th>
                                    <th className="pe-4 py-3 text-end">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="border-top-0">
                                {filteredWorkouts.map((workout) => (
                                    <tr
                                        key={workout.workout_id}
                                    >
                                        <td className="ps-4 py-3 fw-semibold font-monospace small text-emerald-400">
                                            {formatDisplayDate(workout.date)}
                                        </td>
                                        {displayMode == All.ALL &&
                                            <td className="py-3 text-center font-monospace small">
                                                {workout.workout_type.replaceAll("_", " ")}
                                            </td>}
                                        <td className="py-3 text-center fw-bold font-monospace">
                                            {workout.workout_arm}
                                        </td>
                                        <td className="py-3 text-center fw-bold font-monospace">
                                            {workout.grip_type}
                                        </td>
                                        <td className="py-3 text-center fw-bold font-monospace">
                                            {workout.edge_size}{workout.edge_size != null && "mm"}
                                        </td>
                                        <td className="py-3 text-center font-monospace small">
                                            {
                                                workout.workout_type == WorkoutType.PEAK_FORCE_TEST ?
                                                    <TestResultsPeakForce workoutId={workout.workout_id}
                                                                          compact={true}/> :
                                                    workout.workout_type == WorkoutType.CRITICAL_FORCE_TEST_REPEATERS ?
                                                        <TestResultsCriticalForce workoutId={workout.workout_id}
                                                                                  compact={true}/> :
                                                        null
                                            }

                                        </td>
                                        <td className="pe-4 py-3 text-end">
                                            <div className="d-inline-flex gap-2">
                                                <button
                                                    onClick={() => navigate(`/workout-results/${workout.workout_id}`)}
                                                    className="btn btn-sm btn-outline-info rounded-pill px-3"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    onClick={() => navigate(`/workout-edit/${workout.workout_id}`)}
                                                    className="btn btn-sm btn-outline-warning rounded-pill px-3"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={(e) => handleWorkoutDeletion(e, workout.workout_id)}
                                                    className="btn btn-sm btn-outline-danger rounded-pill px-2"
                                                    title="Delete this record"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>
        </PageContainer>
    );
}
