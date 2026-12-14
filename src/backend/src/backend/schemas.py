from __future__ import annotations

import dataclasses
import enum
from datetime import datetime
from enum import StrEnum
from typing import List, Optional

from pydantic import BaseModel


class WorkoutArm(enum.Enum):
    __test__ = False

    LEFT = "left"
    RIGHT = "right"
    BOTH = "both"


class WorkoutType(enum.Enum):
    __test__ = False

    CRITICAL_FORCE_TEST_REPEATERS = "CRITICAL_FORCE_TEST_REPEATERS"
    CRITICAL_FORCE_TEST_SUSTAIN = "CRITICAL_FORCE_TEST_SUSTAIN"
    PEAK_FORCE_TEST = "PEAK_FORCE_TEST"
    WORKOUT_REPEATERS = "WORKOUT_REPEATERS"


@dataclasses.dataclass
class RepeaterStructure:
    countdown: Optional[int]
    pull_duration: Optional[int]
    rest_reps_duration: Optional[int]
    rest_sets_duration: Optional[int]
    number_reps: Optional[int]
    number_sets: Optional[int]


class WorkoutSchema(BaseModel):
    timestamp: datetime
    workout_id: str
    workout_type: WorkoutType
    workout_arm: WorkoutArm
    grip_type: Optional[str]
    edge_size: Optional[float]
    notes: Optional[str]
    repeater_structure: Optional[RepeaterStructure]


class WorkoutUpdateSchema(BaseModel):
    """Editable workout fields. Other fields sent by the client (id, timestamp, type,
    repeater_structure) are ignored, so they cannot be changed through the update endpoint."""
    workout_arm: WorkoutArm
    grip_type: Optional[str]
    edge_size: Optional[float]
    notes: Optional[str]


class WorkoutEventType(enum.Enum):
    __test__ = False

    WORKOUT_START = "WORKOUT_START"
    PULL_START = "PULL_START"
    REST_START = "REST_START"
    WORKOUT_END = "WORKOUT_END"
    WORKOUT_ABORT = "WORKOUT_ABORT"


class WorkoutEventSchema(BaseModel):
    timestamp: datetime
    event_type: WorkoutEventType


class Commands(StrEnum):
    TARE = "tare"
    START = "start"
    STOP = "stop"
    RESET_MAX_WEIGHT = "reset_max_weight"


class PeakForceTestSchema(BaseModel):
    set_peaks: List[float]
    max_force: float


class CriticalForceTestSchema(BaseModel):
    set_averages: List[float]
    critical_force: float
    w_prime: float
