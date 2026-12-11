import React, {useRef, useState} from "react";
import {useNavigate} from "react-router";
import {
    generateWorkoutId,
    getPhaseStyles,
    playBeep,
    type RepeaterStructure,
    sendNewWorkout,
    sendWorkoutPhase,
    WorkoutArm,
    WorkoutPhase,
    WorkoutPhaseEvent,
    WorkoutType
} from "./workout-commons.ts";
import {defaultRepeaterStructure, workoutParamsPresets} from "../config.ts";
import {resetMaxWeight, Scale} from "./Scale.tsx";
import "../../styles/common.scss"
import {ButtonHome, NumberInputRow, PageContainer, ScaleContainer} from "./utilComponents.tsx";
import {capFirst} from "../utils.ts";


function InputWorkoutArm() {
    return (
        <div className="mx-auto">
            <div className="input-group">
                <input type="radio" className="btn-check" name="arm" id="option1"
                       autoComplete="off" value={WorkoutArm.LEFT} defaultChecked={true}/>
                <label className="btn btn-outline-dark" style={{
                    borderTopLeftRadius: "0.375em",
                    borderBottomLeftRadius: "0.375em"
                }} htmlFor="option1">Left arm</label>

                <input type="radio" className="btn-check" name="arm" id="option2" autoComplete="off"
                       value={WorkoutArm.RIGHT}/>
                <label className="btn btn-outline-dark" htmlFor="option2">Right arm</label>

                <input type="radio" className="btn-check" name="arm" id="option3" autoComplete="off"
                       value={WorkoutArm.BOTH}/>
                <label className="btn btn-outline-dark" htmlFor="option3">Both arms</label>
            </div>
        </div>
    )
}


const REPEATER_STRUCTURE_FIELD_NAMES: Record<keyof RepeaterStructure, string> = {
    numberReps: "Number of reps",
    numberSets: "Number of sets",
    countdown: "Countdown [s]",
    pullDuration: "Pull duration [s]",
    restRepsDuration: "Rest between reps [s]",
    restSetsDuration: "Rest between sets [s]",
}

function TargetWeightInput() {
    const [targetWeight, setTargetWeight] = useState<boolean>(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.currentTarget.value == "targetWeight") {
            setTargetWeight(true)
        } else if (e.currentTarget.value == "maxPull") {
            setTargetWeight(false)
        } else {
            console.error("Unrecognized radio value")
        }
    }

    return <>
        <div className="mx-auto">
            <div className="input-group">
                <input type="radio" className="btn-check" name="targetWeightOrMaxPull" id="maxPull" autoComplete="off"
                       value="maxPull" onChange={handleChange} defaultChecked={!targetWeight} />
                <label className="btn btn-outline-dark" htmlFor="maxPull" style={{
                    borderTopLeftRadius: "0.375em",
                    borderBottomLeftRadius: "0.375em"
                }}>Max pull</label>

                <input type="radio" className="btn-check" name="targetWeightOrMaxPull" id="targetWeight"
                       autoComplete="off" value="targetWeight" defaultChecked={targetWeight} onChange={handleChange}/>
                <label className="btn btn-outline-dark" htmlFor="targetWeight">Target weight</label>
            </div>
        </div>
        {targetWeight && (
            <NumberInputRow field_id="targetWeightValue" field_name="Target weight [kg]" defaultValue={10} />
        )}
    </>
}

function CustomSelect({name, id, possibleValues}: { name: string, id: string, possibleValues: string[] }) {
    const [isOther, setIsOther] = useState<boolean>(false);

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setIsOther(e.currentTarget.value == "other")
    }

    return (<>
        <select className="form-select" name={name} id={id} onChange={handleChange}>
            {possibleValues.map(v => <option value={v}>{v}</option>)}
            <option value="other">Other</option>
        </select>
        {isOther && <input type="text" className="form-control" name={name} autoFocus={true} />}
    </>)
}

function _Workout({workoutType, resetWorkout} : {
    workoutType: WorkoutType,
    resetWorkout: () => void,
}) {
    const navigate = useNavigate();

    const [phase, setPhase] = useState<WorkoutPhase>(WorkoutPhase.idle);
    const [currentRep, setCurrentRep] = useState<number>(1);
    const [currentSet, setCurrentSet] = useState<number>(1);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [targetWeight, setTargetWeight] = useState<number | null>(null);

    const currentWorkoutIdRef = useRef<string | null>(null);
    const timerRef = useRef<number | null>(null);
    const phaseRef = useRef<WorkoutPhase>(phase);
    const currentRepRef = useRef<number>(currentRep);
    const currentSetRef = useRef<number>(currentSet);
    const phaseEndTimeRef = useRef<number>(0);
    const lastTriggeredSecondRef = useRef<number>(-1);

    const workoutParams = workoutParamsPresets(workoutType);
    const [repeaterStructure, setRepeaterStructure] = useState<RepeaterStructure>(workoutParams.repeaterStructure || defaultRepeaterStructure);
    const repeaterStructureRef = useRef<RepeaterStructure>(repeaterStructure);
    const testOrWorkout = workoutParams.isAssessment ? "test" : "workout"
    const repeaterStructureKeys = Object.keys(repeaterStructure) as Array<keyof RepeaterStructure>;


    const startWorkout = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);

        const workoutArm = formData.get("arm") as WorkoutArm;
        const gripType = String(formData.get("gripType"))
        const edgeSize = Number(formData.get("edgeSize"))
        const customNotes = String(formData.get("customNotes"))

        repeaterStructureKeys.map(k => {
            const v = formData.get(k);
            if (v != null) {
                repeaterStructure[k] = Number(v)
            }
        })

        repeaterStructureRef.current = repeaterStructure;
        setRepeaterStructure(repeaterStructure);

        if (!workoutParams.isAssessment) {
            if (formData.get("targetWeightOrMaxPull") == "targetWeight") {
                setTargetWeight(Number(formData.get("targetWeightValue")))
            } else {
                setTargetWeight(null)
            }
        }




        currentWorkoutIdRef.current = generateWorkoutId(workoutParams.workoutIdPrefix);
        await sendNewWorkout(currentWorkoutIdRef.current, workoutType, repeaterStructure, workoutArm, gripType, edgeSize, customNotes)
        sendWorkoutPhase(WorkoutPhaseEvent.WORKOUT_START, currentWorkoutIdRef.current);

        const now = performance.now();
        phaseRef.current = WorkoutPhase.countdown;
        setPhase(WorkoutPhase.countdown);
        setCurrentRep(1);
        setCurrentSet(1);
        currentRepRef.current = 1
        currentSetRef.current = 1

        setTimeLeft(repeaterStructureRef.current.countdown);
        phaseEndTimeRef.current = now + repeaterStructureRef.current.countdown * 1000;
        lastTriggeredSecondRef.current = repeaterStructureRef.current.countdown;

        if (timerRef.current) {
            clearInterval(timerRef.current);
        }
        timerRef.current = window.setInterval(checkTimer, 50);
    };

    const checkTimer = () => {
        const now = performance.now();
        const msRemaining = phaseEndTimeRef.current - now;
        const secondsRemaining = Math.max(0, Math.ceil(msRemaining / 1000));

        if (secondsRemaining !== lastTriggeredSecondRef.current) {
            lastTriggeredSecondRef.current = secondsRemaining;
            setTimeLeft(secondsRemaining);

            if (secondsRemaining <= 3 && secondsRemaining > 0) {
                if (phaseRef.current === 'countdown' || phaseRef.current === 'rest') {
                    playBeep(440, 200);
                }
            }
        }

        if (msRemaining <= 0) {
            switch (phaseRef.current) {
                case WorkoutPhase.countdown:
                    playBeep(880, 600);
                    resetMaxWeight()
                    phaseRef.current = WorkoutPhase.pull;
                    setPhase(WorkoutPhase.pull);
                    sendWorkoutPhase(WorkoutPhaseEvent.PULL_START, currentWorkoutIdRef.current);

                    phaseEndTimeRef.current += repeaterStructureRef.current.pullDuration * 1000;
                    lastTriggeredSecondRef.current = repeaterStructureRef.current.pullDuration;
                    setTimeLeft(repeaterStructureRef.current.pullDuration);
                    break;
                case WorkoutPhase.pull:
                    if (currentRepRef.current >= repeaterStructureRef.current.numberReps) {
                        // finished all reps in a set
                        playBeep(1200, 1000);
                        if (currentSetRef.current >= repeaterStructureRef.current.numberSets) {
                            // finished all sets
                            phaseRef.current = WorkoutPhase.finished;
                            setPhase(WorkoutPhase.finished);
                            sendWorkoutPhase(WorkoutPhaseEvent.WORKOUT_END, currentWorkoutIdRef.current);

                            if (timerRef.current) {
                                clearInterval(timerRef.current);
                                timerRef.current = null;
                            }
                        } else {
                            // move to the next set
                            currentRepRef.current = 0;
                            setCurrentRep(currentRepRef.current);
                            currentSetRef.current += 1;
                            setCurrentSet(currentSetRef.current);

                            phaseRef.current = WorkoutPhase.rest;
                            setPhase(WorkoutPhase.rest);
                            sendWorkoutPhase(WorkoutPhaseEvent.REST_START, currentWorkoutIdRef.current);

                            phaseEndTimeRef.current += repeaterStructureRef.current.restSetsDuration * 1000;
                            lastTriggeredSecondRef.current = repeaterStructureRef.current.restSetsDuration;
                            setTimeLeft(repeaterStructureRef.current.restSetsDuration);
                        }
                    } else {
                        // move to next rep
                        playBeep(550, 400);
                        phaseRef.current = WorkoutPhase.rest;
                        setPhase(WorkoutPhase.rest);
                        sendWorkoutPhase(WorkoutPhaseEvent.REST_START, currentWorkoutIdRef.current);

                        phaseEndTimeRef.current += repeaterStructureRef.current.restRepsDuration * 1000;
                        lastTriggeredSecondRef.current = repeaterStructureRef.current.restRepsDuration;
                        setTimeLeft(repeaterStructureRef.current.restRepsDuration);
                    }
                    break;
                case WorkoutPhase.rest:
                    playBeep(880, 500);
                    resetMaxWeight()
                    phaseRef.current = WorkoutPhase.pull;
                    setPhase(WorkoutPhase.pull);
                    sendWorkoutPhase(WorkoutPhaseEvent.PULL_START, currentWorkoutIdRef.current);

                    phaseEndTimeRef.current += repeaterStructureRef.current.pullDuration * 1000;
                    lastTriggeredSecondRef.current = repeaterStructureRef.current.pullDuration;
                    setTimeLeft(repeaterStructureRef.current.pullDuration);
                    currentRepRef.current += 1;
                    setCurrentRep(currentRepRef.current);
                    break;
                default:
                    console.error("Unrecognized phase:", phaseRef.current);
            }
        }
    };

    const abortWorkout = () => {
        sendWorkoutPhase(WorkoutPhaseEvent.WORKOUT_ABORT, currentWorkoutIdRef.current);

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        resetWorkout();
    };


    const phaseStyle = getPhaseStyles(phase);

    return (
        <ScaleContainer bgStyle={phaseStyle.bg} style={{transition: 'all 0.3s ease'}}>
            <div className="text-center mb-3">
                <h1 className="fw-bold text-light">{workoutParams.workoutTitle}</h1>
                {workoutParams.workoutSubtitle && <h2 className="text-light-emphasis">{workoutParams.workoutSubtitle}</h2>}
            </div>
            {phase != 'idle' && (
                <div className="text-center mb-3">
                    <h1 className="h4 fw-bold mb-1">{phaseStyle.title}</h1>
                    {phase !== 'finished' && repeaterStructure.numberSets > 1 && (
                        <div><div className="badge bg-black px-3 py-2 font-monospace fs-6">Set {currentSet} / {repeaterStructure.numberSets}</div></div>
                    )}
                    {phase !== 'finished' && repeaterStructure.numberReps > 1 && (
                        <div><div className="badge bg-black px-3 py-2 font-monospace fs-6">Rep {currentRep} / {repeaterStructure.numberReps}</div></div>
                    )}
                </div>
            )}

            {phase !== 'idle' && phase !== 'finished' && (
                <div className="text-center my-4">
                    <div className="display-1 font-monospace fw-bold">{timeLeft}s</div>
                </div>
            )}

            {phase === 'finished' ? (
                <div className="card bg-dark border-secondary p-4 w-100"
                     style={{maxWidth: '450px', borderRadius: '1rem'}}>
                    <div className="row g-2 mb-2">
                        <button
                            onClick={() => navigate(`/test-results/${currentWorkoutIdRef.current}`)}
                            className="btn btn-primary fw-bold px-4 py-2 w-100 shadow-sm border-0"
                        >
                            View Test Results
                        </button>
                        <button
                            onClick={resetWorkout}
                            className="btn btn-light fw-bold px-4 py-2 w-100 shadow-sm border-0"
                        >
                            Restart the {testOrWorkout}
                        </button>
                    </div>
                </div>
            ) : (<>
                    <Scale displayMaxWeight={workoutType == WorkoutType.PEAK_FORCE_TEST} targetWeight={targetWeight}/>
                    <div className="d-grid gap-2">
                        {phase === 'idle' ? (
                            <>
                                <div className="card card-body bg-dark-subtle">
                                    <p>{workoutParams.workoutDescription}</p>
                                    <form onSubmit={startWorkout} className="d-grid gap-2">
                                        <InputWorkoutArm />

                                        <div className="row g-3">
                                            <div className="col-6">
                                                <label htmlFor="gripType" className="form-label">Grip type:</label>
                                            </div>
                                            <div className="col-6">
                                                <CustomSelect name="gripType" id="gripType" possibleValues={["Half crimp", "Three finger drag"]} />
                                            </div>
                                        </div>

                                        <NumberInputRow field_id="edgeSize" field_name="Edge size [mm]"  defaultValue={20}/>
                                        <hr />
                                        {(Object.entries(REPEATER_STRUCTURE_FIELD_NAMES) as Array<[keyof RepeaterStructure, string]>)
                                            .filter(([k, _]) => workoutParams.customizableFields.includes(k))
                                            .map(([k, v]) =>
                                                <NumberInputRow key={k} field_id={k} field_name={v}
                                                                defaultValue={repeaterStructure[k]}/>
                                            )}

                                        {workoutParams.isAssessment || <><hr /><TargetWeightInput/></>}

                                        <hr />
                                        <div className="row g-3">
                                            <div>
                                                <textarea className="form-control" placeholder="Custom notes..." name="customNotes"/>
                                            </div>
                                        </div>
                                        <button type="submit"
                                                className="btn btn-primary btn-lg py-3 fw-bold rounded-3 shadow-sm">
                                            Start {capFirst(testOrWorkout)}
                                        </button>
                                    </form>
                                </div>
                            </>
                        ) : (
                            <button onClick={abortWorkout}
                                    className="btn btn-outline-light btn-lg py-3 fw-bold rounded-3">
                                Abort {capFirst(testOrWorkout)}
                            </button>
                        )}
                    </div>
                </>
            )}
        </ScaleContainer>
    );
}

export function Workout({workoutType}:{ workoutType: WorkoutType }) {
    const [key, setKey] = useState<number>(0)

    const resetWorkout = () => {
        setKey(oldKey => oldKey + 1)
    }

    return (
        <PageContainer>
            <ButtonHome />
            <_Workout key={key} resetWorkout={resetWorkout} workoutType={workoutType}/>
        </PageContainer>
    );
}