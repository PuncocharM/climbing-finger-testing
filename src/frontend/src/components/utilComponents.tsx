import {useNavigate} from "react-router";
import React, {useState} from "react";


export function PageContainer({children}: { children: React.ReactNode }) {
    return <div
        className="bg-dark text-light min-vh-screen d-flex flex-column align-items-center justify-content-center p-3">
        {children}
    </div>
}

export function ScaleContainer({children, bgStyle, style}: {
    children?: React.ReactNode,
    bgStyle?: string,
    style?: object
}) {
    if (!bgStyle) {
        bgStyle = "bg-secondary border-secondary"
    }

    return <div className={"card shadow-lg p-4 w-100 " + bgStyle}
                style={{maxWidth: '450px', borderRadius: '1rem', ...style}}>
        {children}
    </div>
}

function ButtonBack({path, title}: { path: string, title: string }) {
    const navigate = useNavigate()

    return (
        <div className="flex-column align-items-start justify-content-lg-start w-100">
            <button onClick={() => navigate(path)}
                    className="btn btn-outline-secondary btn-sm mb-3">
                ← {title}
            </button>
        </div>
    )
}

export function ButtonHome() {
    return <ButtonBack path="/" title="Back to Scale Dashboard"/>
}

export function ButtonBackToWorkouts() {
    return <ButtonBack path="/history" title="Back to All Workouts"/>
}

export function LoadingSpinner() {
    return <div className="d-flex justify-content-center">
        <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
        </div>
    </div>;
}

export function ErrorCard({title, error}: { title: string, error: string }) {
    return <div className="card bg-danger p-4 text-center border-0 shadow w-100" style={{maxWidth: '400px'}}>
        <h3 className="h5 fw-bold mb-2">{title}</h3>
        <p className="small opacity-75 mb-4">{error}</p>
    </div>;
}

export function NumberInputRow({field_id, field_name, defaultValue, onChange}: {
    field_id: string,
    field_name: string,
    defaultValue: number,
    onChange?: any
}) {
    return (
        <div className="row g-3">
            <div className="col-6">
                <label htmlFor={field_id} className="form-label">{field_name}:</label>
            </div>
            <div className="col-6">
                <input type="number" className="form-control" name={field_id} id={field_id} min={1}
                       defaultValue={defaultValue} onChange={onChange}/>
            </div>
        </div>
    )
}

export function CustomSelect({name, id, possibleValues, setter}: {
    name: string,
    id: string,
    possibleValues: string[],
    setter?: (value: (((prevState: string) => string) | string)) => void
}) {
    const [isOther, setIsOther] = useState<boolean>(false);

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setIsOther(e.currentTarget.value == "other")
        if (e.currentTarget.value != "other" && setter != null) {
            setter(e.currentTarget.value);
        }
    }

    return (<>
        <select className="form-select" name={name} id={id} onChange={handleChange}>
            {possibleValues.map(v => <option value={v}>{v}</option>)}
            <option value="other">Other</option>
        </select>
        {isOther && <input type="text" className="form-control" name={name} autoFocus={true}/>}
    </>)
}