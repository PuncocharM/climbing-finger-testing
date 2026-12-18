import React from 'react';
import {useParams, useSearchParams} from 'react-router';
import "../../styles/common.scss"

import {ButtonBackToWorkouts, ButtonHome, ErrorCard, PageContainer} from "../components/utilComponents.tsx";
import {WorkoutEditForm} from "../components/WorkoutEditForm.tsx";


export default function WorkoutEdit(): React.JSX.Element {
    const {workoutId} = useParams<{ workoutId: string }>();
    const [searchParams, _] = useSearchParams()

    let n: string;
    if (searchParams.get("origin") === "results") {
        n = `/workout-results/${workoutId}`
    } else {
        n = "/history"
    }

    return (
        <PageContainer>
            <ButtonHome/>
            <ButtonBackToWorkouts/>

            {workoutId ? <WorkoutEditForm
                workoutId={workoutId}
                navigateDelete="/history"
                navigateCancel={n}
                navigateSave={n}
            /> : <ErrorCard title="Error" error="No workout id"/>}

        </PageContainer>
    );
}
