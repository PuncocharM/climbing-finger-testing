import React, {useEffect, useRef, useState} from 'react';
import {useNavigate, useParams} from 'react-router';
import "../../styles/common.scss"
import axios from "axios";
import {Chart as ChartJS} from "chart.js";

import {
    ButtonBackToWorkouts,
    ButtonHome,
    ErrorCard,
    LoadingSpinner,
    PageContainer
} from "../components/utilComponents.tsx";
import {
    deleteWorkout,
    type ScaleData,
    type WorkoutEventSchema,
    type WorkoutSchema,
    WorkoutType
} from "../components/workout-commons.ts";
import {config} from "../config.ts";

import Chart from "../components/ChartScaleData.tsx";
import {TestResultsCriticalForce, TestResultsPeakForce} from "../components/TestResults.tsx";


export default function WorkoutResults() {
    const {workoutId} = useParams<{ workoutId: string }>();
    const navigate = useNavigate();

    const [workout, setWorkout] = useState<WorkoutSchema | null>(null);
    const [testEvents, setTestEvents] = useState<WorkoutEventSchema[]>([]);
    const [scaleData, setScaleData] = useState<ScaleData | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const chartRef = useRef<ChartJS<'line'> | null>(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        Promise.all([
            axios.get<WorkoutSchema>(`${config.apiEndpoint}/workouts/${workoutId}`),
            axios.get<WorkoutEventSchema[]>(`${config.apiEndpoint}/workouts/${workoutId}/workout-events`),
            axios.get<ScaleData>(`${config.apiEndpoint}/workouts/${workoutId}/scale-data`),
        ])
            .then(([entryRes, eventsRes, scaleRes]) => {
                setWorkout(entryRes.data);
                setTestEvents(eventsRes.data);
                setScaleData(scaleRes.data);

                if (eventsRes.data.length == 0) {
                    setError("No events found for the test entry");
                }
            })
            .catch((e) => {
                setError(e.response?.data?.detail || e.message || "An error occurred.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, [workoutId]);


    const handleDeleteClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        deleteWorkout(workoutId!)
            .then(() => navigate('/history'))
    };

    const handleRecalculateClick = async (e: React.MouseEvent) => {
        e.stopPropagation();

        axios.post(`${config.apiEndpoint}/workouts/${workoutId}/recalculate`, {})
        .catch(r => {
            alert(`Error in recalculation: ${r.message || "Could not complete operation."}`);
        })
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
                <ErrorCard title="Failed to load test results" error={error || "Could not retrieve data."}/>
            </PageContainer>
        );
    }

    const hasData = !!scaleData && scaleData.timestamps.length > 0;

    return (
        <PageContainer>
            <ButtonHome/>
            <ButtonBackToWorkouts/>
            <div className="container-md py-4" style={{maxWidth: '900px'}}>
                <div
                    className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-2">
                    <div className="mb-4">
                        <div className="d-flex align-items-center gap-3">
                            <h1 className="h3 fw-bold m-0">Test results</h1>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-warning rounded-pill px-3"
                                onClick={() => navigate(`/workout-edit/${workout.workout_id}?origin=results`)}
                            >
                                Edit
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-danger rounded-pill px-3"
                                onClick={handleDeleteClick}
                            >
                                Delete
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                onClick={handleRecalculateClick}
                            >
                                Recalculate Results
                            </button>
                        </div>
                        <div className="font-monospace small">ID: {workout.workout_id}</div>
                        <div className="font-monospace small">Edge
                            size: {workout.edge_size}{workout.edge_size != null && "mm"}</div>
                        <div className="font-monospace small">Grip type: {workout.grip_type}</div>
                        <div className="font-monospace small"><span
                            className="text-capitalize">{workout.workout_arm}</span> arm
                        </div>
                        <div className="font-monospace small">Custom notes: <pre>{workout.notes}</pre></div>
                        {workout.workout_type == WorkoutType.PEAK_FORCE_TEST &&
                            <TestResultsPeakForce workoutId={workout.workout_id}/>}
                        {workout.workout_type == WorkoutType.CRITICAL_FORCE_TEST_REPEATERS &&
                            <TestResultsCriticalForce workoutId={workout.workout_id}/>}
                    </div>
                    {hasData && (
                        <div className="btn-group btn-group-sm  mt-auto mb-0" role="group"
                             aria-label="Chart zoom controls">
                            <button type="button" className="btn btn-outline-light"
                                    onClick={() => chartRef.current?.zoom(1.25)}>+
                            </button>
                            <button type="button" className="btn btn-outline-light"
                                    onClick={() => chartRef.current?.zoom(0.8)}>−
                            </button>
                            <button type="button" className="btn btn-outline-light"
                                    onClick={() => chartRef.current?.resetZoom()}>Reset zoom
                            </button>
                        </div>
                    )}
                </div>


                <div className="card bg-light p-4 shadow mb-3 border-0" style={{borderRadius: '1rem'}}>
                    {hasData ? (
                        <div style={{position: 'relative', height: 420}}>
                            <Chart testEvents={testEvents} scaleData={scaleData} chartRef={chartRef}/>
                        </div>
                    ) : (
                        <div className="text-center py-5">No scale data recorded for this test.</div>
                    )}
                </div>

                <div className="text-center text-muted small mb-2">
                    Scroll to zoom · drag to pan · hover or tap a point for exact values
                </div>

                <div className="d-flex justify-content-center gap-4 text-muted small px-2 font-monospace">
                    <div><span className="d-inline-block rounded" style={{
                        width: 12,
                        height: 12,
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        marginRight: 4
                    }}></span> Pull Phase (7s)
                    </div>
                    <div><span className="d-inline-block rounded" style={{
                        width: 12,
                        height: 12,
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        marginRight: 4
                    }}></span> Rest/Prep Phase (3s/10s)
                    </div>
                </div>

            </div>
        </PageContainer>
    );
}
