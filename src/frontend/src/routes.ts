import {type RouteConfig, index, route} from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("test-critical-force-repeaters", "routes/test-critical-force-repeaters.tsx"),
    route("test-critical-force-sustain", "routes/test-critical-force-sustain.tsx", ),
    route("test-peak-force", "routes/test-peak-force.tsx"),
    route("workout-repeaters", "routes/workout-repeaters.tsx"),
    route("workout-results/:workoutId", "routes/workout-results.tsx"),
    route("history", "routes/workout-history.tsx"),
    route("workout-edit/:workoutId", "routes/workout-edit.tsx"),
] satisfies RouteConfig;
