import {useEffect, useState} from "react";
import axios from "axios";
import {config} from "../config.ts";
import {ErrorCard, LoadingSpinner} from "./utilComponents.tsx";

interface PeakForceTestResult {
    set_peaks: number[]
    max_force: number
}

interface CriticalForceTestResult {
    set_averages: number[]
    critical_force: number
    w_prime: number
}

export function TestResultsPeakForce({workoutId, compact}: { workoutId: string, compact?: boolean }) {
    const [testResults, setTestResults] = useState<PeakForceTestResult | null>(null)
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        axios.get<PeakForceTestResult>(`${config.apiEndpoint}/workouts/${workoutId}/test-results-peak-force`)
            .then(r => {
                setTestResults(r.data)
            })
            .catch(e => {
                setError(e.response?.data?.detail || e.message || "An error occurred.");
            })
            .finally(() => {
                setLoading(false);
            })

    }, [workoutId])

    if (loading) {
        return <LoadingSpinner />
    }

    if (error || testResults == null) {
        return <ErrorCard title="Failed to load peak force test results" error={error || "Could not retrieve data."} />
    }

    if (compact === true) {
        return (
            <>{testResults.max_force.toFixed(2)} kg</>
        )
    }

    return (
        <div>
            <div>Max force overall: <strong>{testResults.max_force.toFixed(2)} kg</strong></div>
            <div>Max force each set: {testResults.set_peaks.map(w => w.toFixed(2) + " kg").join(" | ")}</div>
        </div>
    )
}


export function TestResultsCriticalForce({workoutId, compact}: { workoutId: string, compact?: boolean }) {
    const [testResults, setTestResults] = useState<CriticalForceTestResult | null>(null)
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        axios.get<CriticalForceTestResult>(`${config.apiEndpoint}/workouts/${workoutId}/test-results-critical-force`)
            .then(r => {
                setTestResults(r.data)
            })
            .catch(e => {
                setError(e.response?.data?.detail || e.message || "An error occurred.");
            })
            .finally(() => {
                setLoading(false);
            })

    }, [workoutId])

    if (loading) {
        return <LoadingSpinner />
    }

    if (error || testResults == null) {
        return <ErrorCard title="Failed to load peak force test results" error={error || "Could not retrieve data."} />
    }

    if (compact === true) {
        return (<>
            CF: {testResults.critical_force.toFixed(2)} kg, W': {testResults.w_prime.toFixed(2)} kg
        </>)
    }

    return (
        <div>
            <div>Critical force: <strong>{testResults.critical_force.toFixed(2)} kg</strong></div>
            <div>W': <strong>{testResults.w_prime.toFixed(2)} kg</strong></div>
            <div>Median force each set: {testResults.set_averages.map(w => w.toFixed(2) + " kg").join(" | ")}</div>
        </div>
    )
}